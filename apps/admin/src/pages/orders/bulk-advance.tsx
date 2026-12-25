import { useState } from "react";
import { Button, Flex, Modal, Tag, Typography } from "antd";
import type { RoleCode, Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { allowedNextStep, ORDER_STATUS } from "../../lib/labels";
import { unwrap } from "../../lib/problem";

type OrderSummary = Schema<"OrderSummary">;
type Result = { code: string; ok: boolean; text: string };

/** Chuyển nhiều đơn sang bước kế tiếp: gọi lần lượt từng đơn và báo kết quả từng đơn. */
export function BulkAdvance({ selected, showButton, roles, onDone }: {
  selected: OrderSummary[];
  showButton: boolean;
  roles: readonly RoleCode[];
  onDone: () => void;
}) {
  // Chụp lại lúc mở hộp xác nhận để `expectedStatus` đúng với những gì người bấm đã thấy.
  const [pending, setPending] = useState<OrderSummary[] | null>(null);
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!pending || busy) return;
    setBusy(true);
    const done: Result[] = [];
    for (const order of pending) {
      try {
        const updated = await unwrap(
          api.POST("/admin/orders/{orderId}/advance", {
            params: { path: { orderId: order.id } },
            body: { expectedStatus: order.status },
          }),
          "Chưa chuyển được bước.",
        );
        done.push({ code: order.orderCode, ok: true, text: `Đã chuyển sang: ${ORDER_STATUS[updated.status].label}.` });
      } catch (e) {
        done.push({ code: order.orderCode, ok: false, text: (e as { message: string }).message });
      }
    }
    setResults(done);
    setBusy(false);
    onDone();
  };

  const close = () => {
    setPending(null);
    setResults(null);
  };
  const succeeded = results?.filter((r) => r.ok).length ?? 0;

  return (
    <>
      {showButton && (
        <Button type="primary" disabled={!selected.length} onClick={() => setPending(selected)}>
          Chuyển bước{selected.length ? ` (${selected.length})` : ""}
        </Button>
      )}
      <Modal
        title={results ? `Đã chuyển ${succeeded}/${results.length} đơn` : `Chuyển ${pending?.length ?? 0} đơn sang bước kế tiếp`}
        open={pending !== null}
        onCancel={busy ? undefined : close}
        footer={
          results ? (
            <Button type="primary" onClick={close}>
              Xong
            </Button>
          ) : (
            <Flex justify="end" gap={8}>
              <Button onClick={close} disabled={busy}>
                Hủy
              </Button>
              <Button type="primary" loading={busy} onClick={run}>
                Xác nhận chuyển
              </Button>
            </Flex>
          )
        }
      >
        <Flex vertical gap={8} component="ul" style={{ listStyle: "none", padding: 0, margin: 0, maxHeight: 360, overflowY: "auto" }}>
          {results
            ? results.map((r) => (
                <li key={r.code}>
                  <Tag color={r.ok ? "green" : "red"}>{r.ok ? "Thành công" : "Lỗi"}</Tag>
                  <Typography.Text strong>{r.code}</Typography.Text> {r.text}
                </li>
              ))
            : pending?.map((o) => {
                const next = allowedNextStep(o.status, roles);
                return (
                  <li key={o.id}>
                    <Typography.Text strong>{o.orderCode}</Typography.Text> sang: {next ? ORDER_STATUS[next].label : "—"}
                  </li>
                );
              })}
        </Flex>
      </Modal>
    </>
  );
}
