import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Flex, Input, InputNumber, Modal, Space, Typography } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { unwrap } from "../../lib/problem";

type PurchaseOrder = Schema<"PurchaseOrder">;

const qty = (n: number) => n.toLocaleString("vi-VN");

/** Đơn thu mua nhà cung cấp đã xác nhận: kho nghiệm thu để mở dòng tồn. */
export function PendingReceipts() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [receivingPo, setReceivingPo] = useState<PurchaseOrder | null>(null);
  const [acceptedQty, setAcceptedQty] = useState<number>(0);
  const [rejectedQty, setRejectedQty] = useState<number>(0);
  const [shrinkageQty, setShrinkageQty] = useState<number>(0);
  const [receiptNote, setReceiptNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
    <>
      {pendingReceipts.length > 0 && (
        <Card size="small" style={{ marginBottom: 12 }} styles={{ body: { maxHeight: 110, overflowY: "auto" } }}>
          <Flex vertical gap={6}>
            <Typography.Text strong>Đơn thu mua chờ nghiệm thu nhập kho ({pendingReceipts.length})</Typography.Text>
            {pendingReceipts.map((po) => (
              <Flex key={po.id} justify="space-between" align="center" gap={12} wrap>
                <span>
                  <Typography.Text strong>{po.code}</Typography.Text> · {po.productName} · lô {po.batchCode} ·{" "}
                  {po.supplierName} · {qty(po.orderedQty)} {po.unit} · hạn giao {dayjs(po.deliveryDue).format("DD/MM/YYYY")}
                </span>
                <Button type="primary" size="small" onClick={() => openReceiveModal(po)}>
                  Nghiệm thu
                </Button>
              </Flex>
            ))}
          </Flex>
        </Card>
      )}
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
                  aria-label="Số lượng đạt"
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
                  aria-label="Số lượng từ chối"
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
                  aria-label="Số lượng hao hụt"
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
    </>
  );
}
