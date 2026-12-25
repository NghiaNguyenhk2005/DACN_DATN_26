"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { Schema } from "@farmery/contract";
import { Button } from "@/components/ui/button";
import { rebuyOrder } from "@/lib/data/order-actions";
import { formatQty } from "@/lib/format";

const SKIP_LABELS: Record<Schema<"RebuyResult">["skipped"][number]["reason"], string> = {
  not_on_sale: "đã ngừng bán",
  out_of_stock: "đã hết hàng",
  cart_full: "giỏ hàng đã đầy",
};

/** Đủ món thì server action chuyển thẳng tới giỏ; thiếu món thì liệt kê để người mua biết trước khi mở giỏ. */
export function RebuyButton({ orderId }: { orderId: string }) {
  const [error, setError] = useState("");
  const [partial, setPartial] = useState<Schema<"RebuyResult"> | null>(null);
  const [pending, startTransition] = useTransition();

  const rebuy = () => startTransition(async () => {
    setError("");
    const result = await rebuyOrder(orderId);
    if (result.ok) setPartial(result.data);
    else setError(result.message);
  });

  if (partial) {
    return (
      <section role="status" className="rounded-panel border border-border p-4 text-small text-ink-2">
        <p className="mb-2 font-semibold text-ink">Một số món không lấy đủ như đơn cũ</p>
        <ul className="mb-3 list-disc pl-5">
          {partial.skipped.map((s) => <li key={s.productName}>{s.productName}: {SKIP_LABELS[s.reason]}</li>)}
          {partial.reduced.map((r) => (
            <li key={r.productName}>{r.productName}: chỉ còn {formatQty(r.added)}, đơn cũ mua {formatQty(r.wanted)}</li>
          ))}
        </ul>
        {partial.cart.items.length > 0 && (
          <Link href="/gio-hang" className="inline-grid h-11 place-items-center rounded-btn bg-primary px-5 text-title font-semibold text-white hover:bg-primary-hover">
            Mở giỏ hàng
          </Link>
        )}
      </section>
    );
  }
  return (
    <div>
      <Button type="button" disabled={pending} onClick={rebuy}>Mua lại</Button>
      {error && <p role="alert" className="mt-2 text-small text-danger">{error}</p>}
    </div>
  );
}
