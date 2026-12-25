import { useState } from "react";
import { usePermissions } from "@refinedev/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Flex, Input, Modal, Skeleton, Switch, Table, Tag, Typography } from "antd";
import type { RoleCode, Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { unwrap } from "../../lib/problem";

type Concept = Schema<"SearchConcept">;
type SearchAlert = Schema<"SearchAlert">;

const STATUS: Record<Concept["status"], { label: string; color: string }> = {
  proposed: { label: "Đề xuất", color: "blue" },
  applied: { label: "Đang áp dụng", color: "green" },
  rejected: { label: "Bị loại", color: "default" },
  blocked: { label: "Bị chặn", color: "red" },
  removed: { label: "Đã gỡ", color: "orange" },
};

const REASONS: Record<string, string> = {
  duplicate_key: "Đã có trong từ điển gốc",
  blocked_term: "Chứa từ bị chặn",
  too_few_repeats: "Chưa đủ số lần tìm",
  below_similarity: "Độ tương đồng thấp",
  daily_quota: "Hết hạn mức trong ngày",
};

const percent = (v: number) => `${Math.round(v * 100)}%`;

function alertText(a: SearchAlert): string {
  if (a.rule === "empty_rate_spike") {
    return `Tỷ lệ câu tìm không ra kết quả hôm nay là ${percent(a.observedValue)}, vượt ngưỡng ${percent(a.thresholdValue)}.`;
  }
  if (a.rule === "quota_exceeded") return `Có ${a.observedValue} đề xuất đạt yêu cầu, vượt hạn mức ${a.thresholdValue} mỗi ngày.`;
  return "Dịch vụ AI không phản hồi khi chạy đề xuất. Tìm kiếm vẫn hoạt động bình thường.";
}

const STATE_KEY = ["search-dictionary"];
const CONCEPTS_KEY = ["search-concepts"];

export function SearchDictionaryPage() {
  const { data: roles } = usePermissions<RoleCode[]>({});
  const canEdit = !!roles?.includes("platform_owner");
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [removing, setRemoving] = useState<Concept | null>(null);
  const [reason, setReason] = useState("");

  const state = useQuery({
    queryKey: STATE_KEY,
    queryFn: () => unwrap(api.GET("/admin/search-dictionary"), "Không tải được từ điển tìm kiếm."),
  });
  const concepts = useQuery({
    queryKey: CONCEPTS_KEY,
    queryFn: () => unwrap(api.GET("/admin/search-concepts"), "Không tải được danh sách từ khóa."),
  });
  const refresh = () =>
    Promise.all([queryClient.invalidateQueries({ queryKey: STATE_KEY }), queryClient.invalidateQueries({ queryKey: CONCEPTS_KEY })]);
  const onError = (e: unknown) => void message.error((e as { message?: string }).message);

  const toggle = useMutation({
    mutationFn: (enabled: boolean) => unwrap(api.PUT("/admin/search-dictionary", { body: { enabled } }), "Chưa đổi được công tắc."),
    onSuccess: async (saved) => {
      await refresh();
      message.success(saved.enabled ? "Đã bật tự bổ sung từ khóa." : "Đã tắt; tìm kiếm chỉ dùng từ điển gốc.");
    },
    onError,
  });

  const run = useMutation({
    mutationFn: () => unwrap(api.POST("/admin/search-concepts/run"), "Chưa chạy được đề xuất."),
    onSuccess: async (result) => {
      await refresh();
      if (!result.ran) message.warning("Chưa chạy được: tính năng đang tắt hoặc dịch vụ AI không phản hồi.");
      else message.success(`Đã thêm ${result.applied} từ khóa, loại ${result.rejected} đề xuất.`);
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: ({ id, why }: { id: string; why: string }) =>
      unwrap(
        api.POST("/admin/search-concepts/{conceptId}/remove", { params: { path: { conceptId: id } }, body: { reason: why } }),
        "Chưa gỡ được từ khóa.",
      ),
    onSuccess: async () => {
      setRemoving(null);
      await refresh();
      message.success("Đã gỡ từ khóa.");
    },
    onError,
  });

  const acknowledge = useMutation({
    mutationFn: async (alertId: string) => {
      const { response } = await api.POST("/admin/search-dictionary/alerts/{alertId}/acknowledge", { params: { path: { alertId } } });
      if (!response.ok) throw { message: "Chưa xác nhận được cảnh báo." };
    },
    onSuccess: refresh,
    onError,
  });

  if (state.isLoading) return <Skeleton active />;
  if (state.isError || !state.data) {
    return <Alert type="error" showIcon message={(state.error as { message?: string } | null)?.message ?? "Không tải được dữ liệu."} />;
  }

  return (
    <Flex vertical gap={16}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        Từ điển tìm kiếm
      </Typography.Title>

      <Card>
        <Flex justify="space-between" align="center" gap={16} wrap>
          <Flex align="center" gap={12}>
            <Switch
              checked={state.data.enabled}
              disabled={!canEdit}
              loading={toggle.isPending}
              onChange={(checked) => toggle.mutate(checked)}
              aria-label="Tự bổ sung từ khóa"
            />
            <Typography.Text>
              Tự bổ sung từ khóa từ những câu khách tìm nhiều lần mà ít kết quả.
            </Typography.Text>
          </Flex>
          {canEdit && (
            <Button type="primary" disabled={!state.data.enabled} loading={run.isPending} onClick={() => run.mutate()}>
              Chạy đề xuất ngay
            </Button>
          )}
        </Flex>
        <Typography.Paragraph type="secondary" style={{ margin: "12px 0 0" }}>
          Từ bị chặn: {state.data.blockedTerms.join(", ") || "chưa có"}
        </Typography.Paragraph>
      </Card>

      {state.data.alerts.map((a) => (
        <Alert
          key={a.id}
          type="warning"
          showIcon
          message={alertText(a)}
          description={new Date(a.createdAt).toLocaleString("vi-VN")}
          action={
            <Button size="small" onClick={() => acknowledge.mutate(a.id)}>
              Đã xem
            </Button>
          }
        />
      ))}

      <Table<Concept>
        rowKey="id"
        loading={concepts.isLoading}
        dataSource={concepts.data ?? []}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
        scroll={{ x: 800 }}
        locale={{ emptyText: "Chưa có từ khóa nào được đề xuất." }}
        columns={[
          { title: "Câu khách tìm", dataIndex: "keyPhrase" },
          { title: "Danh mục ghép", dataIndex: "targetValue", render: (v: string) => v || "—" },
          { title: "Độ tương đồng", dataIndex: "confidence", render: (v: number | null) => (v === null ? "—" : v.toLocaleString("vi-VN")) },
          { title: "Số lần tìm", dataIndex: "queryCount" },
          {
            title: "Trạng thái",
            dataIndex: "status",
            render: (v: Concept["status"], row) => (
              <>
                <Tag color={STATUS[v].color}>{STATUS[v].label}</Tag>
                {row.rejectReason && <Typography.Text type="secondary">{REASONS[row.rejectReason] ?? row.rejectReason}</Typography.Text>}
              </>
            ),
          },
          { title: "Thời điểm", dataIndex: "decidedAt", render: (v: string | null) => (v ? new Date(v).toLocaleString("vi-VN") : "—") },
          {
            title: "",
            key: "actions",
            render: (_, row) =>
              canEdit && row.status === "applied" ? (
                <Button
                  danger
                  size="small"
                  onClick={() => {
                    setReason("");
                    setRemoving(row);
                  }}
                >
                  Gỡ
                </Button>
              ) : null,
          },
        ]}
      />

      <Modal
        title={removing ? `Gỡ “${removing.keyPhrase}” → ${removing.targetValue}` : ""}
        open={!!removing}
        onCancel={() => setRemoving(null)}
        okText="Gỡ từ khóa"
        cancelText="Hủy"
        okButtonProps={{ danger: true, disabled: reason.trim().length < 3 }}
        confirmLoading={remove.isPending}
        onOk={() => removing && remove.mutate({ id: removing.id, why: reason.trim() })}
      >
        <Typography.Paragraph>Cặp đã gỡ sẽ không được hệ thống thêm lại.</Typography.Paragraph>
        <Input.TextArea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={3} placeholder="Lý do gỡ" />
      </Modal>
    </Flex>
  );
}
