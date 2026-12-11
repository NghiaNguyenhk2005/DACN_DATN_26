import { useState, type MouseEvent } from "react";
import { List } from "@refinedev/antd";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Alert, List as AntList, Card, Checkbox, Flex, Grid, Select, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { fetchAll } from "../../lib/fetch-all";
import { allowedNextStep, ORDER_QUEUES, ORDER_STATUS } from "../../lib/labels";
import { unwrap } from "../../lib/problem";
import { currentRoles } from "../../providers/auth-provider";
import { BulkAdvance } from "./bulk-advance";

type OrderSummary = Schema<"OrderSummary">;

const EMPTY_TEXT = "Không có đơn nào trong hàng này.";

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}₫`;
const fmtTime = (v: string) => dayjs(v).format("HH:mm DD/MM/YYYY");
const statusTag = (s: OrderSummary["status"]) => <Tag color={ORDER_STATUS[s].color}>{ORDER_STATUS[s].label}</Tag>;

const loadOrders = () =>
  fetchAll<OrderSummary>((cursor) =>
    unwrap(api.GET("/admin/orders", { params: { query: { cursor, limit: 100 } } }), "Không tải được danh sách đơn."),
  );

export function OrderList() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const roles = currentRoles();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const orders = useQuery({ queryKey: ["orders", "all"], queryFn: loadOrders });

  const warehouseOnly = roles.includes("staff_warehouse") && !roles.includes("staff_operations");
  const defaultKey = warehouseOnly ? "can-dong-goi" : "tat-ca";
  const queue = ORDER_QUEUES.find((q) => q.key === params.get("hang")) ?? ORDER_QUEUES.find((q) => q.key === defaultKey)!;
  const status = queue.statuses.length ? null : params.get("trangThai");

  const all = orders.data ?? [];
  const inQueue = (statuses: readonly OrderSummary["status"][]) => all.filter((o) => !statuses.length || statuses.includes(o.status));
  const rows = inQueue(queue.statuses).filter((o) => !status || o.status === status);
  const canAdvance = (o: OrderSummary) => allowedNextStep(o.status, roles) !== null;
  const selected = rows.filter((o) => selectedIds.includes(o.id) && canAdvance(o));
  const selectable = rows.some(canAdvance);

  const show = (next: Record<string, string>) => {
    setSelectedIds([]);
    setParams(next);
  };
  const open = (o: OrderSummary) => (e: MouseEvent) => {
    if (!(e.target as HTMLElement).closest("a, label, input, .ant-table-selection-column")) navigate(`/van-hanh/${o.id}`);
  };
  const codeLink = (o: OrderSummary) => (
    <Link to={`/van-hanh/${o.id}`} style={{ whiteSpace: "nowrap" }}>
      {o.orderCode}
    </Link>
  );

  return (
    <List title="Vận hành đơn">
      <Tabs
        activeKey={queue.key}
        onChange={(hang) => show({ hang })}
        items={ORDER_QUEUES.map((q) => ({ key: q.key, label: orders.data ? `${q.label} (${inQueue(q.statuses).length})` : q.label }))}
      />
      {orders.isError && <Alert type="error" showIcon message={(orders.error as { message: string }).message} style={{ marginBottom: 16 }} />}
      <Flex wrap gap={8} justify="space-between" style={{ marginBottom: 12 }}>
        {queue.statuses.length ? (
          <span />
        ) : (
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ minWidth: 220 }}
            value={status ?? undefined}
            onChange={(value?: string) => show(value ? { hang: queue.key, trangThai: value } : { hang: queue.key })}
            options={Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))}
          />
        )}
        {/* Luôn gắn trên trang: hàng việc rỗng sau khi chuyển thì hộp kết quả vẫn còn. */}
        <BulkAdvance
          selected={selected}
          showButton={selectable}
          roles={roles}
          onDone={() => {
            setSelectedIds([]);
            void orders.refetch();
          }}
        />
      </Flex>

      {screens.md === false ? (
        <AntList
          key={queue.key}
          loading={orders.isLoading}
          dataSource={rows}
          locale={{ emptyText: EMPTY_TEXT }}
          pagination={rows.length > 20 ? { pageSize: 20, simple: true } : false}
          renderItem={(o) => (
            <Card key={o.id} size="small" style={{ marginBottom: 8, cursor: "pointer" }} onClick={open(o)}>
              <Flex justify="space-between" align="center" gap={8}>
                <Flex align="center" gap={8}>
                  {canAdvance(o) && (
                    <Checkbox
                      aria-label={`Chọn đơn ${o.orderCode}`}
                      checked={selectedIds.includes(o.id)}
                      onChange={(e) => setSelectedIds((ids) => (e.target.checked ? [...ids, o.id] : ids.filter((id) => id !== o.id)))}
                    />
                  )}
                  {codeLink(o)}
                </Flex>
                <Typography.Text strong>{vnd(o.totalAmount)}</Typography.Text>
              </Flex>
              <Flex vertical gap={4} align="start" style={{ marginTop: 8 }}>
                {statusTag(o.status)}
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {o.buyerName ?? "—"} · {o.itemCount} món · {fmtTime(o.placedAt)}
                </Typography.Text>
              </Flex>
            </Card>
          )}
        />
      ) : (
        <Table<OrderSummary>
          key={queue.key}
          loading={orders.isLoading}
          dataSource={rows}
          locale={{ emptyText: EMPTY_TEXT }}
          rowKey="id"
          scroll={{ x: 760 }}
          pagination={{ pageSize: 20, simple: true, showSizeChanger: false, hideOnSinglePage: true }}
          onRow={(o) => ({ onClick: open(o), style: { cursor: "pointer" } })}
          rowSelection={
            selectable
              ? {
                  selectedRowKeys: selected.map((o) => o.id),
                  onChange: (keys) => setSelectedIds(keys as string[]),
                  getCheckboxProps: (o) => ({ disabled: !canAdvance(o), "aria-label": `Chọn đơn ${o.orderCode}` }),
                }
              : undefined
          }
        >
          <Table.Column<OrderSummary> title="Mã đơn" render={(_, o) => codeLink(o)} />
          <Table.Column<OrderSummary> dataIndex="buyerName" title="Khách" render={(v?: string) => v ?? "—"} />
          <Table.Column<OrderSummary> dataIndex="status" title="Trạng thái" width={200} render={statusTag} />
          <Table.Column<OrderSummary> dataIndex="itemCount" title="Số món" width={90} align="right" />
          <Table.Column<OrderSummary> dataIndex="totalAmount" title="Tổng tiền" width={130} align="right" render={vnd} />
          <Table.Column<OrderSummary> dataIndex="placedAt" title="Đặt lúc" width={150} render={fmtTime} />
        </Table>
      )}
    </List>
  );
}
