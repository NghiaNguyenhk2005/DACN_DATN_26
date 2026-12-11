import { useEffect, useState } from "react";
import { List, useTable } from "@refinedev/antd";
import { useInvalidate, type CrudFilter } from "@refinedev/core";
import { Link } from "react-router";
import { App, Button, Card, Flex, Input, Select, Table, Tag } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { unwrap } from "../../lib/problem";
import { currentRoles } from "../../providers/auth-provider";
import { nextOrderStep, ORDER_STATUS } from "../../lib/labels";

type OrderSummary = Schema<"OrderSummary">;

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}₫`;

function filterValue(filters: CrudFilter[], field: string): string | undefined {
  const f = filters.find((x) => "field" in x && x.field === field);
  return f?.value as string | undefined;
}

export function OrderList() {
  const { tableProps, filters, setFilters } = useTable<OrderSummary>({
    resource: "orders",
    pagination: { pageSize: 20 },
    sorters: { mode: "off" },
    syncWithLocation: true,
  });

  const roles = currentRoles();
  const warehouse = roles.includes("staff_warehouse");
  const operations = roles.includes("staff_operations");
  const [selection, setSelection] = useState<string[]>([]);
  const [trips, setTrips] = useState<Schema<"RetailTransferTrip">[]>([]);
  const [busy, setBusy] = useState(false);
  const invalidate = useInvalidate();
  const { message } = App.useApp();

  useEffect(() => {
    if (!warehouse) return;
    let cancelled = false;
    void unwrap(api.GET("/admin/transfer-trips"), "Chưa tải được danh sách chuyến.").then((data) => {
      if (!cancelled) setTrips(data);
    }).catch((error: Error) => {
      if (!cancelled) message.error(error.message);
    });
    return () => { cancelled = true; };
  }, [warehouse, message]);

  async function changeTrip(tripId?: string) {
    setBusy(true);
    try {
      const result = await unwrap(tripId
        ? api.POST("/admin/transfer-trips/{tripId}/handover", { params: { path: { tripId } } })
        : api.POST("/admin/transfer-trips", { body: { orderIds: selection } }), "Chưa cập nhật được chuyến.");
      setTrips((current) => [result, ...current.filter((trip) => trip.id !== result.id)]);
      setSelection([]);
      await invalidate({ resource: "orders", invalidates: ["list"] });
    } catch (error) {
      message.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function advanceSelected() {
    const orders = (tableProps.dataSource ?? []).filter((order) => selection.includes(order.id));
    setBusy(true);
    try {
      const results = await Promise.allSettled(orders.map((order) => unwrap(api.POST("/admin/orders/{orderId}/advance", {
        params: { path: { orderId: order.id } }, body: { expectedStatus: order.status },
      }), `Không chuyển được đơn ${order.orderCode}.`)));
      const updated = results.filter((result) => result.status === "fulfilled").length;
      if (updated === orders.length) message.success(`Đã chuyển bước cho ${updated} đơn.`);
      else message.warning(`Đã chuyển ${updated}/${orders.length} đơn. Tải lại và kiểm tra các đơn còn lại.`);
      setSelection([]);
      await invalidate({ resource: "orders", invalidates: ["list"] });
    } finally {
      setBusy(false);
    }
  }

  const canAdvance = (order: OrderSummary) => {
    const next = nextOrderStep(order.status);
    return !!next && (operations || (warehouse && ["packing", "on_trip", "handed_to_3pl"].includes(next)));
  };
  const canDepart = selection.length > 0 && selection.every((id) =>
    (tableProps.dataSource ?? []).some((order) => order.id === id && order.status === "packing"),
  );

  return (
    <List title="Vận hành đơn">
      {warehouse && (
        <Card size="small" title="Chuyến trung chuyển" style={{ marginBottom: 16 }}>
          <Flex vertical gap={8}>
            <Button disabled={!canDepart || busy} onClick={() => void changeTrip()}>Cho các đơn đã chọn khởi hành</Button>
            {trips.map((trip) => (
              <Flex key={trip.id} gap={8} align="center" wrap>
                <span>{trip.code} · {trip.orderIds.length} đơn</span>
                {trip.status === "departed"
                  ? <Button disabled={busy} onClick={() => void changeTrip(trip.id)}>Bàn giao chặng cuối</Button>
                  : <Tag>Đã bàn giao</Tag>}
              </Flex>
            ))}
          </Flex>
        </Card>
      )}
      <Flex wrap gap={8} style={{ marginBottom: 16 }}>
        <Input.Search
          aria-label="Tìm đơn"
          placeholder="Mã đơn hoặc số điện thoại"
          defaultValue={filterValue(filters, "q")}
          maxLength={40}
          allowClear
          style={{ maxWidth: 240 }}
          onSearch={(value) => { setSelection([]); setFilters([{ field: "q", operator: "eq", value: value.trim() }], "merge"); }}
        />
        <Button disabled={busy || !selection.length} onClick={() => void advanceSelected()}>Chuyển bước các đơn đã chọn</Button>
        <Select
          allowClear
          placeholder="Trạng thái"
          style={{ minWidth: 220 }}
          value={filterValue(filters, "status")}
          onChange={(value) => setFilters([{ field: "status", operator: "eq", value }], "merge")}
          options={Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))}
        />
      </Flex>
      <Table
        {...tableProps}
        rowKey="id"
        rowSelection={operations || warehouse ? {
          selectedRowKeys: selection,
          onChange: (keys) => setSelection(keys.map(String)),
          getCheckboxProps: (order) => ({ disabled: !canAdvance(order) || busy }),
        } : undefined}
        scroll={{ x: 760 }}
        pagination={tableProps.pagination && { ...tableProps.pagination, simple: true, showSizeChanger: false }}
      >
        <Table.Column<OrderSummary>
          dataIndex="orderCode"
          title="Mã đơn"
          render={(code: string, row) => <Link to={`/van-hanh/${row.id}`}>{code}</Link>}
        />
        <Table.Column<OrderSummary> dataIndex="buyerName" title="Khách" render={(v?: string) => v ?? "—"} />
        <Table.Column<OrderSummary>
          dataIndex="status"
          title="Trạng thái"
          width={200}
          render={(s: OrderSummary["status"]) => <Tag color={ORDER_STATUS[s].color}>{ORDER_STATUS[s].label}</Tag>}
        />
        <Table.Column<OrderSummary> title="Thanh toán" dataIndex="paymentOption" render={(value?: OrderSummary["paymentOption"]) => value === "cod" ? "COD" : value ? "Trả trước" : "—"} />
        <Table.Column<OrderSummary> title="Khung giao" render={(_, row: OrderSummary) => row.deliveryDate ? `${dayjs(row.deliveryDate).format("DD/MM")} · ${row.deliverySlot}` : "—"} />
        <Table.Column<OrderSummary> dataIndex="itemCount" title="Số món" width={90} align="right" />
        <Table.Column<OrderSummary>
          dataIndex="totalAmount"
          title="Tổng tiền"
          width={130}
          align="right"
          render={(v: number) => vnd(v)}
        />
        <Table.Column<OrderSummary>
          dataIndex="placedAt"
          title="Đặt lúc"
          width={150}
          render={(v: string) => dayjs(v).format("HH:mm DD/MM/YYYY")}
        />
      </Table>
    </List>
  );
}
