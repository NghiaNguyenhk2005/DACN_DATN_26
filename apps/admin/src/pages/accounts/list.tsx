import { useState } from "react";
import { List, useTable } from "@refinedev/antd";
import { useGetIdentity, useInvalidate, type CrudFilter } from "@refinedev/core";
import { Alert, App, Button, Flex, Form, Input, Modal, Select, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { RoleCode, Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { unwrap } from "../../lib/problem";
import { ROLE_LABELS } from "../../lib/roles";

type Account = Schema<"AccountAdmin">;

const STATUS: Record<Schema<"AccountStatus">, { label: string; color: string }> = {
  active: { label: "Hoạt động", color: "green" },
  locked: { label: "Đang khóa", color: "red" },
};

const roleLabel = (role: RoleCode) =>
  ROLE_LABELS[role] ?? { buyer_retail: "Khách lẻ", buyer_wholesale: "Khách sỉ", seller: "Nhà cung cấp" }[role as string] ?? role;

function filterValue(filters: CrudFilter[], field: string): string | undefined {
  const f = filters.find((x) => "field" in x && x.field === field);
  return f?.value as string | undefined;
}

export function AccountList() {
  const { data: me } = useGetIdentity<{ id: string }>();
  const [target, setTarget] = useState<Account | null>(null);
  const { tableProps, filters, setFilters } = useTable<Account>({
    resource: "accounts",
    pagination: { pageSize: 20 },
    sorters: { mode: "off" },
    syncWithLocation: true,
  });
  const setFilter = (field: string, value: string | undefined) => setFilters([{ field, operator: "eq", value }], "merge");

  return (
    <List title="Tài khoản">
      <Flex wrap gap={8} style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          aria-label="Tìm tài khoản"
          placeholder="Tìm theo tên hoặc email"
          style={{ maxWidth: 320 }}
          maxLength={100}
          defaultValue={filterValue(filters, "q")}
          onSearch={(value) => setFilter("q", value.trim() || undefined)}
        />
        <Select
          allowClear
          aria-label="Lọc theo trạng thái"
          placeholder="Trạng thái"
          style={{ minWidth: 160 }}
          value={filterValue(filters, "status")}
          onChange={(v) => setFilter("status", v)}
          options={Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))}
        />
      </Flex>
      <Table
        {...tableProps}
        rowKey="id"
        scroll={{ x: 860 }}
        pagination={tableProps.pagination && { ...tableProps.pagination, simple: true, showSizeChanger: false }}
      >
        <Table.Column<Account>
          dataIndex="displayName"
          title="Tài khoản"
          render={(name: string, row) => (
            <>
              <Typography.Text strong>{name}</Typography.Text>
              <br />
              <Typography.Text type="secondary">{row.email ?? "Chưa có email"}</Typography.Text>
            </>
          )}
        />
        <Table.Column<Account>
          dataIndex="roles"
          title="Vai trò"
          render={(roles: RoleCode[]) => roles.map((role) => <Tag key={role}>{roleLabel(role)}</Tag>)}
        />
        <Table.Column<Account>
          dataIndex="status"
          title="Trạng thái"
          render={(status: Account["status"], row) => (
            <>
              <Tag color={STATUS[status].color}>{STATUS[status].label}</Tag>
              {row.lock && (
                <Typography.Paragraph type="secondary" style={{ margin: "4px 0 0" }}>
                  {row.lock.reason} · {row.lock.lockedBy}, {dayjs(row.lock.lockedAt).format("HH:mm DD/MM/YYYY")}
                </Typography.Paragraph>
              )}
            </>
          )}
        />
        <Table.Column<Account>
          title="Thao tác"
          width={130}
          render={(_, row) =>
            row.id === me?.id ? (
              <Typography.Text type="secondary">Chính bạn</Typography.Text>
            ) : (
              <Button danger={row.status === "active"} onClick={() => setTarget(row)}>
                {row.status === "active" ? "Khóa" : "Mở khóa"}
              </Button>
            )
          }
        />
      </Table>
      {target && <LockModal key={target.id} account={target} onClose={() => setTarget(null)} />}
    </List>
  );
}

function LockModal({ account, onClose }: { account: Account; onClose: () => void }) {
  const locking = account.status === "active";
  const verb = locking ? "Khóa" : "Mở khóa";
  const invalidate = useInvalidate();
  const { message } = App.useApp();
  const [form] = Form.useForm<{ reason: string }>();
  const [busy, setBusy] = useState(false);

  const submit = async ({ reason }: { reason: string }) => {
    setBusy(true);
    const params = { path: { userId: account.id } };
    const body = { reason: reason.trim() };
    try {
      await unwrap(
        locking ? api.POST("/admin/users/{userId}/lock", { params, body }) : api.POST("/admin/users/{userId}/unlock", { params, body }),
        `Chưa ${verb.toLowerCase()} được tài khoản.`,
      );
      message.success(`Đã ${verb.toLowerCase()} tài khoản ${account.displayName}.`);
      onClose();
    } catch (error) {
      message.error((error as Error).message);
    } finally {
      setBusy(false);
      await invalidate({ resource: "accounts", invalidates: ["list"] });
    }
  };

  return (
    <Modal
      open
      title={`${verb} tài khoản ${account.displayName}?`}
      okText={`${verb} tài khoản`}
      cancelText="Hủy"
      okButtonProps={{ danger: locking }}
      confirmLoading={busy}
      onOk={form.submit}
      onCancel={busy ? undefined : onClose}
    >
      {locking && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Người dùng bị đăng xuất ngay và không đăng nhập lại được cho tới khi mở khóa. Đơn hàng đang chạy và tin đang bán không tự dừng."
        />
      )}
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item
          name="reason"
          label="Lý do"
          extra={locking ? "Người dùng nhìn thấy lý do này khi đăng nhập." : undefined}
          rules={[{ required: true, whitespace: true, message: "Nhập lý do." }, { min: 3, message: "Lý do cần ít nhất 3 ký tự." }]}
        >
          <Input.TextArea maxLength={300} showCount autoSize={{ minRows: 2, maxRows: 5 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
