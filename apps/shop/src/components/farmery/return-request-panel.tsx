"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { Schema } from "@farmery/contract";
import { Button } from "@/components/ui/button";
import { fileReturn } from "@/lib/data/order-actions";

const decisionLabels = {
  full_refund: "Hoàn tiền",
  replacement: "Đổi hàng",
  rejected: "Từ chối",
} satisfies Record<Schema<"RetailReturnDecision">, string>;

export function ReturnRequestPanel({ order }: { order: Schema<"OrderDetail"> }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const field = "h-11 w-full rounded-btn border border-border px-3";

  if (order.returnCase) {
    const { decision } = order.returnCase;
    return <section className="rounded-panel border border-border p-4">
      <p>{decision ? "Yêu cầu đổi trả đã được xử lý" : "Đang xem xét yêu cầu đổi trả"}</p>
      {decision && <p className="text-small">{decisionLabels[decision]}</p>}
    </section>;
  }
  if (order.status !== "delivered") return null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      const result = await fileReturn(order.id, {
        reason: String(form.get("reason") ?? "").trim(),
        photoUrl: String(form.get("photo") ?? "").trim(),
      });
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-panel border border-border p-4">
      <label className="grid gap-1 text-small">Lý do đổi trả
        <input className={field} name="reason" required minLength={3} maxLength={500} disabled={pending} />
      </label>
      <label className="grid gap-1 text-small">Đường dẫn ảnh
        <input className={field} name="photo" type="url" required maxLength={2048} disabled={pending} />
      </label>
      {error && <p role="alert" className="text-small text-danger">{error}</p>}
      <Button type="submit" disabled={pending}>Gửi yêu cầu đổi trả</Button>
    </form>
  );
}
