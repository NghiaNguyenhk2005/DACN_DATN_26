import { useState, type MouseEvent } from "react";
import { List } from "@refinedev/antd";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Alert, List as AntList, Card, Checkbox, Flex, Grid, Input, Select, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { allowedNextStep, ORDER_QUEUES, ORDER_STATUS } from "../../lib/labels";
import { currentRoles } from "../../providers/auth-provider";
import { BulkAdvance } from "./bulk-advance";
import { ALL_ORDERS_KEY, loadOrders } from "./load-orders";
import { TransferTrips } from "./transfer-trips";

type OrderSummary = Schema<"OrderSummary">;

const EMPTY_TEXT = "Không có đơn nào trong hàng này.";

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}₫`;
const fmtTime = (v: string) => dayjs(v).format("HH:mm DD/MM/YYYY");
const payment = (o: OrderSummary) => (o.paymentOption === "cod" ? "COD" : o.paymentOption ? "Trả trước" : null);
const deliveryWindow = (o: OrderSummary) => (o.deliveryDate ? `${dayjs(o.deliveryDate).format("DD/MM")} · ${o.deliverySlot}` : null);
const statusTag = (s: OrderSummary["status"]) => <Tag color={ORDER_STATUS[s].color}>{ORDER_STATUS[s].label}</Tag>;

export function OrderList() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const roles = currentRoles();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const q = params.get("q") ?? "";
  const orders = useQuery({ queryKey: [...ALL_ORDERS_KEY, q], queryFn: () => loadOrders(q) });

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

  const show = (next: Record<string, string>, keyword = q) => {
    setSelectedIds([]);
    setParams(keyword ? { ...next, q: keyword } : next);
  };
  const refresh = () => {
    setSelectedIds([]);
    void orders.refetch();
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
        <Flex wrap gap={8}>
          <Input.Search
            key={q}
            aria-label="Tìm đơn"
            placeholder="Mã đơn hoặc số điện thoại"
            defaultValue={q}
            maxLength={40}
            allowClear
            style={{ width: 260 }}
            onSearch={(value) => show(status ? { hang: queue.key, trangThai: status } : { hang: queue.key }, value.trim())}
          />
          {!queue.statuses.length && (
            <Select
              allowClear
              placeholder="Trạng thái"
              style={{ minWidth: 220 }}
              value={status ?? undefined}
              onChange={(value?: string) => show(value ? { hang: queue.key, trangThai: value } : { hang: queue.key })}
              options={Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))}
            />
          )}
        </Flex>
        {/* Luôn gắn trên trang: hàng việc rỗng sau khi chuyển thì hộp kết quả vẫn còn. */}
        <BulkAdvance selected={selected} showButton={selectable} roles={roles} onDone={refresh} />
      </Flex>

      {roles.includes("staff_warehouse") && <TransferTrips queueKey={queue.key} selected={selected} onChanged={refresh} />}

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
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {[deliveryWindow(o) && `Giao ${deliveryWindow(o)}`, payment(o)].filter(Boolean).join(" · ")}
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
          scroll={{ x: 900 }}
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
          <Table.Column<OrderSummary> title="Khung giao" width={150} render={(_, o) => deliveryWindow(o) ?? "—"} />
          <Table.Column<OrderSummary> dataIndex="itemCount" title="Số món" width={80} align="right" />
          <Table.Column<OrderSummary>
            title="Tổng tiền"
            width={130}
            align="right"
            render={(_, o) => (
              <Flex vertical>
                {vnd(o.totalAmount)}
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {payment(o)}
                </Typography.Text>
              </Flex>
            )}
          />
          <Table.Column<OrderSummary> dataIndex="placedAt" title="Đặt lúc" width={150} render={fmtTime} />
        </Table>
      )}
    </List>
  );
}
