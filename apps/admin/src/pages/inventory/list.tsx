import { useState } from "react";
import { List } from "@refinedev/antd";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Empty, Flex, Input, InputNumber, Modal, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { HOLDING_LOCATION_LABELS, HOLDING_OWNER_LABELS, MOVEMENT_LABELS } from "../../lib/labels";
import { unwrap } from "../../lib/problem";

type StockHolding = Schema<"StockHolding">;
type StockMovement = Schema<"StockMovement">;
type PurchaseOrder = Schema<"PurchaseOrder">;

const qty = (n: number) => n.toLocaleString("vi-VN");

export function InventoryList() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const keyword = search.trim().toLocaleLowerCase("vi-VN");
  const [receivingPo, setReceivingPo] = useState<PurchaseOrder | null>(null);
  const [acceptedQty, setAcceptedQty] = useState<number>(0);
  const [rejectedQty, setRejectedQty] = useState<number>(0);
  const [shrinkageQty, setShrinkageQty] = useState<number>(0);
  const [receiptNote, setReceiptNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["inventory", "holdings"],
    queryFn: () =>
      unwrap(
        api.GET("/admin/inventory/holdings"),
        "Không tải được tồn kho.",
      ),
  });

  const { data: purchaseOrders } = useQuery({
    queryKey: ["procurement", "orders"],
    queryFn: () =>
      unwrap(
        api.GET("/admin/purchase-orders"),
        "Không tải được danh sách đơn thu mua.",
      ).catch(() => [] as PurchaseOrder[]),
  });

  const pendingReceipts = (purchaseOrders ?? []).filter((po) => po.status === "supplier_confirmed");

  const openReceiveModal = (po: PurchaseOrder) => {
    setReceivingPo(po);
    setAcceptedQty(po.orderedQty);
    setRejectedQty(0);
    setShrinkageQty(0);
    setReceiptNote("");
  };

  const handleReceive = async () => {
    if (!receivingPo) return;
    setSubmitting(true);
    try {
      await unwrap(
        api.POST("/admin/purchase-orders/{id}/receive", {
          params: { path: { id: receivingPo.id } },
          body: {
            acceptedQty,
            rejectedQty,
            shrinkageQty,
            note: receiptNote.trim() || undefined,
          },
        }),
        "Không thể nghiệm thu đơn thu mua.",
      );
      message.success(`Đã nghiệm thu đơn ${receivingPo.code} và cập nhật dòng tồn.`);
      setReceivingPo(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["procurement", "orders"] }),
        queryClient.invalidateQueries({ queryKey: ["inventory", "holdings"] }),
      ]);
    } catch (e) {
      message.error((e as { message: string }).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <List title="Tồn kho theo lô">
      {pendingReceipts.length > 0 && (
        <Card
          size="small"
          title={`Đơn thu mua chờ nghiệm thu nhập kho (${pendingReceipts.length})`}
          style={{ marginBottom: 16 }}
        >
          <Table<PurchaseOrder>
            size="small"
            dataSource={pendingReceipts}
            rowKey="id"
            pagination={false}
          >
            <Table.Column<PurchaseOrder> dataIndex="code" title="Mã đơn" width={130} />
            <Table.Column<PurchaseOrder> dataIndex="batchCode" title="Mã lô" width={130} />
            <Table.Column<PurchaseOrder> dataIndex="productName" title="Sản phẩm" />
            <Table.Column<PurchaseOrder> dataIndex="supplierName" title="Nhà cung cấp" />
            <Table.Column<PurchaseOrder>
              title="Sản lượng đặt"
              width={130}
              align="right"
              render={(_, po) => `${qty(po.orderedQty)} ${po.unit}`}
            />
            <Table.Column<PurchaseOrder>
              title="Hạn giao"
              width={110}
              render={(_, po) => dayjs(po.deliveryDue).format("DD/MM/YYYY")}
            />
            <Table.Column<PurchaseOrder>
              title="Thao tác"
              width={130}
              render={(_, po) => (
                <Button type="primary" size="small" onClick={() => openReceiveModal(po)}>
                  Nghiệm thu
                </Button>
              )}
            />
          </Table>
        </Card>
      )}
      <Flex wrap gap={8} style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          aria-label="Lọc theo tên sản phẩm hoặc mã lô"
          placeholder="Tên sản phẩm hoặc mã lô"
          style={{ maxWidth: 320 }}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </Flex>
      {isError && <Alert type="warning" showIcon style={{ marginBottom: 16 }} message={(error as { message?: string }).message} />}
      <Table<StockHolding>
        dataSource={data?.filter((row) =>
          [row.productName, row.batchCode].some((value) => value.toLocaleLowerCase("vi-VN").includes(keyword)),
        )}
        rowClassName={(row) => row.qtyOnHand === 0 ? "inventory-out-of-stock" : ""}
        onRow={(row) => ({ style: row.qtyOnHand === 0 ? { backgroundColor: "#fff1f0" } : undefined })}
        loading={isLoading}
        rowKey="id"
        scroll={{ x: 900 }}
        pagination={{ pageSize: 20, simple: true, showSizeChanger: false }}
        expandable={{ expandedRowRender: (row) => <Movements holdingId={row.id} saleUnit={row.saleUnit} /> }}
      >
        <Table.Column<StockHolding> dataIndex="batchCode" title="Mã lô" />
        <Table.Column<StockHolding> dataIndex="productName" title="Sản phẩm" />
        <Table.Column<StockHolding>
          dataIndex="bestBefore"
          title="Hạn sử dụng"
          width={125}
          render={(date: string) => dayjs(date).format("DD/MM/YYYY")}
        />
        <Table.Column<StockHolding>
          dataIndex="ownerType"
          title="Sở hữu"
          width={130}
          render={(v: StockHolding["ownerType"]) => HOLDING_OWNER_LABELS[v]}
        />
        <Table.Column<StockHolding>
          dataIndex="locationType"
          title="Vị trí"
          width={130}
          render={(v: StockHolding["locationType"]) => HOLDING_LOCATION_LABELS[v]}
        />
        <Table.Column<StockHolding>
          title="Tồn"
          width={110}
          align="right"
          render={(_, row) => row.qtyOnHand === 0 ? <Tag color="red">Hết hàng</Tag> : `${qty(row.qtyOnHand)} ${row.saleUnit}`}
        />
        <Table.Column<StockHolding>
          title="Đang giữ chỗ"
          width={120}
          align="right"
          render={(_, row) => qty(row.qtyReserved)}
        />
        <Table.Column<StockHolding>
          title="Còn bán được"
          width={120}
          align="right"
          render={(_, row) => (row.isLocked ? 0 : qty(Math.max(0, row.qtyOnHand - row.qtyReserved)))}
        />
        <Table.Column<StockHolding>
          dataIndex="isLocked"
          title="Khóa"
          width={90}
          render={(locked: boolean) => (locked ? <Tag color="red">Đã khóa</Tag> : <Tag>Mở</Tag>)}
        />
      </Table>
      <Modal
        title={receivingPo ? `Nghiệm thu đơn ${receivingPo.code} (${receivingPo.batchCode})` : "Nghiệm thu đơn thu mua"}
        open={Boolean(receivingPo)}
        okText="Xác nhận nhập kho"
        cancelText="Hủy"
        okButtonProps={{ loading: submitting }}
        onOk={handleReceive}
        onCancel={() => setReceivingPo(null)}
      >
        {receivingPo && (
          <Space direction="vertical" size="middle" style={{ width: "100%" }}>
            <Typography.Text type="secondary">
              Sản phẩm: <strong>{receivingPo.productName}</strong> — Đặt mua:{" "}
              <strong>{qty(receivingPo.orderedQty)} {receivingPo.unit}</strong>
            </Typography.Text>
            <Flex gap={12}>
              <div style={{ flex: 1 }}>
                <Typography.Text>Đạt ({receivingPo.unit})</Typography.Text>
                <InputNumber
                  min={0}
                  max={receivingPo.orderedQty}
                  value={acceptedQty}
                  onChange={(v) => setAcceptedQty(Number(v ?? 0))}
                  style={{ width: "100%", marginTop: 4 }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Typography.Text>Từ chối ({receivingPo.unit})</Typography.Text>
                <InputNumber
                  min={0}
                  max={receivingPo.orderedQty}
                  value={rejectedQty}
                  onChange={(v) => setRejectedQty(Number(v ?? 0))}
                  style={{ width: "100%", marginTop: 4 }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Typography.Text>Hao hụt ({receivingPo.unit})</Typography.Text>
                <InputNumber
                  min={0}
                  max={receivingPo.orderedQty}
                  value={shrinkageQty}
                  onChange={(v) => setShrinkageQty(Number(v ?? 0))}
                  style={{ width: "100%", marginTop: 4 }}
                />
              </div>
            </Flex>
            <div>
              <Typography.Text>Ghi chú nghiệm thu</Typography.Text>
              <Input.TextArea
                rows={3}
                value={receiptNote}
                onChange={(e) => setReceiptNote(e.target.value)}
                placeholder="Ghi chú chất lượng khi kiểm hàng tại kho..."
                style={{ marginTop: 4 }}
              />
            </div>
          </Space>
        )}
      </Modal>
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
