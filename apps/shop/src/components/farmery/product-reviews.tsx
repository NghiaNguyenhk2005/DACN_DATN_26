"use client";

import { useState, useTransition } from "react";
import type { Schema } from "@farmery/contract";
import { StarRating } from "@/components/farmery/star-rating";
import { loadProductReviews } from "@/lib/data/review-actions";
import { formatDateTimeVi } from "@/lib/format";

/** Đánh giá của người đã mua (FR5.5): điểm trung bình và danh sách mới nhất trước. */
export function ProductReviews({ productId, initial }: { productId: string; initial: Schema<"ProductReviews"> }) {
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const more = () => startTransition(async () => {
    if (!cursor) return;
    setError("");
    const result = await loadProductReviews(productId, cursor);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setItems((shown) => [...shown, ...result.data.items.filter((next) => !shown.some((r) => r.id === next.id))]);
    setCursor(result.data.nextCursor);
  });

  return (
    <section id="danh-gia" className="scroll-mt-24 pt-10" aria-labelledby="tieu-de-danh-gia">
      <h2 id="tieu-de-danh-gia" className="mb-3 text-h2-sm font-bold text-ink md:mb-4 md:text-h2">Đánh giá của người mua</h2>
      {initial.averageRating === null ? (
        <p className="text-small text-muted-foreground">Chưa có đánh giá. Người mua đánh giá được sau khi đơn hoàn tất.</p>
      ) : (
        <>
          <p className="mb-4 flex flex-wrap items-center gap-2 text-small text-ink-2">
            <strong className="text-h3 text-ink">{initial.averageRating.toLocaleString("vi-VN")}</strong>
            <StarRating rating={initial.averageRating} />
            {initial.reviewCount} đánh giá
          </p>
          <ul className="flex flex-col divide-y divide-line">
            {items.map((r) => (
              <li key={r.id} className="py-3 text-small">
                <p className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{r.buyerName}</span>
                  <StarRating rating={r.rating} />
                  <span className="text-caption text-muted-foreground">{formatDateTimeVi(r.createdAt)}</span>
                </p>
                {r.content && <p className="whitespace-pre-line break-words text-ink-2">{r.content}</p>}
              </li>
            ))}
          </ul>
          {cursor && (
            <button type="button" onClick={more} disabled={pending} className="mt-2 min-h-11 text-small font-semibold text-primary">
              Xem thêm đánh giá
            </button>
          )}
          {error && <p role="alert" className="text-small text-danger">{error}</p>}
        </>
      )}
    </section>
  );
}
