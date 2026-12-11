import { useState } from "react";
import { List } from "@refinedev/antd";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { Alert, Empty, Flex, Input, Segmented, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { HOLDING_LOCATION_LABELS, HOLDING_OWNER_LABELS, MOVEMENT_LABELS } from "../../lib/labels";
import { unwrap } from "../../lib/problem";

type StockHolding = Schema<"StockHolding">;
type StockMovement = Schema<"StockMovement">;

const qty = (n: number) => n.toLocaleString("vi-VN");
const amount = (n: number, unit: string) => <span style={{ whiteSpace: "nowrap" }}>{`${qty(n)} ${unit}`}</span>;

const SOON_DAYS = 3;
const daysLeft = (date: string) => dayjs(date).diff(dayjs().startOf("day"), "day");
const expiringSoon = (r: StockHolding) => r.qtyOnHand > 0 && daysLeft(r.bestBefore) <= SOON_DAYS;
const holder = (r: StockHolding) => `${HOLDING_OWNER_LABELS[r.ownerType]} · ${HOLDING_LOCATION_LABELS[r.locationType]}`;

/** Lọc nhanh, giữ trên URL `/kho?loc=<key>`. */
const QUICK_FILTERS: { key: string; label: string; match: (r: StockHolding) => boolean }[] = [
  { key: "tat-ca", label: "Tất cả", match: () => true },
  { key: "sap-het-han", label: "Sắp hết hạn", match: expiringSoon },
  { key: "het-hang", label: "Hết hàng", match: (r) => r.qtyOnHand === 0 },
  { key: "da-khoa", label: "Đã khóa", match: (r) => r.isLocked },
];

function rowBackground(r: StockHolding) {
  if (r.qtyOnHand === 0) return "#fff1f0";
  return expiringSoon(r) ? "#fff7e6" : undefined;
}

function ExpiryTag({ date }: { date: string }) {
  const left = daysLeft(date);
  if (left < 0) return <Tag color="red">Đã hết hạn</Tag>;
  return <Tag color="orange">{left === 0 ? "Hết hạn hôm nay" : `Còn ${left} ngày`}</Tag>;
}

export function InventoryList() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const keyword = search.trim().toLocaleLowerCase("vi-VN");
  const quick = QUICK_FILTERS.find((f) => f.key === params.get("loc")) ?? QUICK_FILTERS[0]!;
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["inventory", "holdings"],
    queryFn: () =>
      unwrap(
        api.GET("/admin/inventory/holdings"),
        "Không tải được tồn kho.",
      ),
  });

  const rows = data
    ?.filter(quick.match)
    .filter((row) => [row.productName, row.batchCode].some((value) => value.toLocaleLowerCase("vi-VN").includes(keyword)))
    .sort((a, b) => a.bestBefore.localeCompare(b.bestBefore));
  // Cả kho cùng một nơi giữ thì ghi một lần ở trên, không lặp thành cột.
  const holders = [...new Set(data?.map(holder))];

  return (
    <List title="Tồn kho theo lô">
      <Flex wrap gap={12} align="center" style={{ marginBottom: 12 }}>
        <Input.Search
          allowClear
          aria-label="Lọc theo tên sản phẩm hoặc mã lô"
          placeholder="Tên sản phẩm hoặc mã lô"
          style={{ maxWidth: 320 }}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div style={{ maxWidth: "100%", overflowX: "auto" }}>
          <Segmented
            value={quick.key}
            onChange={(loc) => setParams(loc === "tat-ca" ? {} : { loc: String(loc) })}
            options={QUICK_FILTERS.map((f) => ({ value: f.key, label: data ? `${f.label} (${data.filter(f.match).length})` : f.label }))}
          />
        </div>
        {holders.length === 1 && <Typography.Text type="secondary">Tất cả: {holders[0]}</Typography.Text>}
      </Flex>
      {isError && <Alert type="warning" showIcon style={{ marginBottom: 16 }} message={(error as { message?: string }).message} />}
      <Table<StockHolding>
        key={quick.key}
        size="small"
        dataSource={rows}
        rowClassName={(row) => row.qtyOnHand === 0 ? "inventory-out-of-stock" : ""}
        onRow={(row) => ({ style: { backgroundColor: rowBackground(row) } })}
        loading={isLoading}
        rowKey="id"
        scroll={{ x: 900 }}
        pagination={{ pageSize: 20, simple: true, showSizeChanger: false, hideOnSinglePage: true }}
        locale={{ emptyText: "Không có lô nào khớp bộ lọc." }}
        expandable={{ expandedRowRender: (row) => <Movements holdingId={row.id} saleUnit={row.saleUnit} /> }}
      >
        <Table.Column<StockHolding>
          title="Mã lô"
          width={200}
          render={(_, row) => (
            <Flex align="center" gap={6} style={{ whiteSpace: "nowrap" }}>
              {row.batchCode}
              {row.isLocked && <Tag color="red">Đã khóa</Tag>}
            </Flex>
          )}
        />
        <Table.Column<StockHolding> dataIndex="productName" title="Sản phẩm" ellipsis />
        <Table.Column<StockHolding>
          title="Hạn sử dụng"
          width={230}
          render={(_, row) => (
            <Flex align="center" gap={6} style={{ whiteSpace: "nowrap" }}>
              <span>{dayjs(row.bestBefore).format("DD/MM/YYYY")}</span>
              {expiringSoon(row) && <ExpiryTag date={row.bestBefore} />}
            </Flex>
          )}
        />
        {holders.length > 1 && <Table.Column<StockHolding> title="Nơi giữ" width={220} render={(_, row) => holder(row)} />}
        <Table.Column<StockHolding>
          title="Tồn"
          width={120}
          align="right"
          render={(_, row) => row.qtyOnHand === 0 ? <Tag color="red">Hết hàng</Tag> : amount(row.qtyOnHand, row.saleUnit)}
        />
        <Table.Column<StockHolding>
          title="Đang giữ chỗ"
          width={125}
          align="right"
          render={(_, row) => (row.qtyReserved ? amount(row.qtyReserved, row.saleUnit) : "—")}
        />
        <Table.Column<StockHolding>
          title="Còn bán được"
          width={130}
          align="right"
          render={(_, row) => amount(row.isLocked ? 0 : Math.max(0, row.qtyOnHand - row.qtyReserved), row.saleUnit)}
        />
      </Table>
    </List>
  );
}

function Movements({ holdingId, saleUnit }: { holdingId: string; saleUnit: string }) {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["inventory", "movements", holdingId],
    queryFn: () =>
      unwrap(
        api.GET("/admin/inventory/holdings/{holdingId}/movements", { params: { path: { holdingId } } }),
        "Không tải được sổ nhập xuất.",
      ),
  });

  if (isError) return <Alert type="warning" showIcon message={(error as { message?: string }).message} />;
  return (
    <Table<StockMovement>
      size="small"
      dataSource={data}
      loading={isLoading}
      rowKey="id"
      pagination={false}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có biến động" /> }}
    >
      <Table.Column<StockMovement>
        dataIndex="createdAt"
        title="Thời điểm"
        width={150}
        render={(v: string) => dayjs(v).format("HH:mm DD/MM/YYYY")}
      />
      <Table.Column<StockMovement>
        dataIndex="movementType"
        title="Loại"
        width={150}
        render={(v: StockMovement["movementType"]) => MOVEMENT_LABELS[v]}
      />
      <Table.Column<StockMovement>
        dataIndex="quantity"
        title="Số lượng"
        width={120}
        align="right"
        render={(n: number) => (
          <Typography.Text type={n < 0 ? "danger" : "success"}>
            {n > 0 ? "+" : ""}
            {qty(n)} {saleUnit}
          </Typography.Text>
        )}
      />
      <Table.Column<StockMovement>
        title="Chứng từ"
        render={(_, m) => `${m.sourceType} #${m.sourceId}`}
      />
      <Table.Column<StockMovement> dataIndex="reason" title="Lý do" render={(v?: string | null) => v ?? "—"} />
    </Table>
  );
}
