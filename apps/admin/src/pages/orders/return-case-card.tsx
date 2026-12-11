import { useState } from "react";
import { useInvalidate } from "@refinedev/core";
import { App, Button, Card, Flex, Typography } from "antd";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { unwrap } from "../../lib/problem";
import { currentRoles } from "../../providers/auth-provider";

export function ReturnCaseCard({ orderId, returnCase }: {
  orderId: string;
  returnCase: NonNullable<Schema<"OrderDetail">["returnCase"]>;
}) {
  const invalidate = useInvalidate();
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);

  async function resolve(decision: Schema<"RetailReturnDecision">) {
    if (busy) return;
    setBusy(true);
    try {
      await unwrap(
        api.POST("/admin/orders/{orderId}/return-request/resolve", { params: { path: { orderId } }, body: { decision } }),
        "Chưa xử lý được yêu cầu đổi trả.",
      );
      message.success("Đã xử lý yêu cầu đổi trả");
      await invalidate({ resource: "orders", invalidates: ["list", "detail"], id: orderId });
    } catch (error) {
      message.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card size="small" title="Yêu cầu đổi trả">
      <Typography.Paragraph>{returnCase.reason}</Typography.Paragraph>
      {returnCase.photoUrl && (
        <Button href={returnCase.photoUrl} target="_blank" rel="noopener noreferrer">
          Xem ảnh đính kèm
        </Button>
      )}
      {returnCase.decision ? (
        <p>Đã xử lý yêu cầu đổi trả</p>
      ) : (
        currentRoles().includes("staff_operations") && (
          <Flex gap={8} wrap style={{ marginTop: 12 }}>
            <Button type="primary" disabled={busy} onClick={() => void resolve("full_refund")}>Hoàn tiền</Button>
            <Button disabled={busy} onClick={() => void resolve("replacement")}>Đổi hàng</Button>
            <Button danger disabled={busy} onClick={() => void resolve("rejected")}>Từ chối</Button>
          </Flex>
        )
      )}
    </Card>
  );
}
