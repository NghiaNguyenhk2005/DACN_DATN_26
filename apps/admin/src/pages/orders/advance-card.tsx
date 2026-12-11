import { useState } from "react";
import { useInvalidate } from "@refinedev/core";
import { useNavigate } from "react-router";
import { App, Button, Flex, Input, Popconfirm } from "antd";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { fetchAll } from "../../lib/fetch-all";
import { ORDER_QUEUES, ORDER_STATUS } from "../../lib/labels";
import { unwrap } from "../../lib/problem";

type OrderStatus = Schema<"OrderStatus">;

/** Đơn đặt sớm nhất đang ở trạng thái `status`, trừ đơn đang xem; null khi đã hết. */
async function findOldestOrder(status: OrderStatus, excludeId: string): Promise<string | null> {
  const orders = await fetchAll<Schema<"OrderSummary">>((cursor) =>
    unwrap(api.GET("/admin/orders", { params: { query: { status, cursor, limit: 100 } } }), "Chưa tải được danh sách đơn."),
  );
  return orders.filter((o) => o.id !== excludeId).sort((a, b) => a.placedAt.localeCompare(b.placedAt))[0]?.id ?? null;
}

export function AdvanceCard({ order, next }: { order: Schema<"OrderDetail">; next: OrderStatus }) {
  const invalidate = useInvalidate();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [note, setNote] = useState("");
  const [seenStatus, setSeenStatus] = useState(order.status);
  const [busy, setBusy] = useState(false);

  const openNext = async (status: OrderStatus) => {
    const nextId = await findOldestOrder(status, order.id);
    if (nextId) {
      navigate(`/van-hanh/${nextId}`);
      return;
    }
    message.info(`Đã hết đơn ở bước "${ORDER_STATUS[status].label}".`);
    const queue = ORDER_QUEUES.find((q) => q.statuses.includes(status));
    navigate(queue ? `/van-hanh?hang=${queue.key}` : "/van-hanh");
  };

  const advance = async (thenOpenNext: boolean) => {
    setBusy(true);
    try {
      const trimmed = note.trim();
      const updated = await unwrap(
        api.POST("/admin/orders/{orderId}/advance", {
          params: { path: { orderId: order.id } },
          body: { expectedStatus: seenStatus, ...(trimmed ? { note: trimmed } : {}) },
        }),
        "Chưa chuyển được bước, vui lòng thử lại.",
      );
      message.success(`Đơn đã chuyển sang: ${ORDER_STATUS[updated.status].label}.`);
      setNote("");
      await invalidate({ resource: "orders", invalidates: ["list", "detail"], id: order.id });
      if (thenOpenNext) await openNext(seenStatus);
    } catch (e) {
      message.error((e as { message: string }).message);
      await invalidate({ resource: "orders", invalidates: ["list", "detail"], id: order.id });
    } finally {
      setBusy(false);
    }
  };

  const confirm = (thenOpenNext: boolean) => ({
    title: `Chuyển đơn sang: ${ORDER_STATUS[next].label}?`,
    okText: "Chuyển bước",
    cancelText: "Hủy",
    disabled: busy,
    // Ghi lại trạng thái đang thấy lúc mở hộp hỏi, để gửi làm `expectedStatus`.
    onOpenChange: (open: boolean) => {
      if (open) setSeenStatus(order.status);
    },
    onConfirm: () => advance(thenOpenNext),
  });

  return (
    <Flex vertical gap={8}>
      <Input.TextArea
        aria-label="Ghi chú khi chuyển bước"
        placeholder="Ghi chú (không bắt buộc), hiện trong tiến trình đơn"
        autoSize={{ minRows: 2, maxRows: 4 }}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <Popconfirm {...confirm(false)}>
        <Button type="primary" block loading={busy}>
          Chuyển sang: {ORDER_STATUS[next].label}
        </Button>
      </Popconfirm>
      <Popconfirm {...confirm(true)}>
        <Button block disabled={busy}>
          Chuyển và mở đơn kế tiếp
        </Button>
      </Popconfirm>
    </Flex>
  );
}
