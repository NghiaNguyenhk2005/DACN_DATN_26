"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Star } from "lucide-react";
import type { Schema } from "@farmery/contract";
import { StarRating } from "@/components/farmery/star-rating";
import { Button } from "@/components/ui/button";
import { createReview } from "@/lib/data/review-actions";
import { cn } from "@/lib/utils";

type ReviewLine = { orderItemId: string; productName: string; review: Schema<"OrderReview"> | null };

/** Một sản phẩm giao từ nhiều lô có nhiều dòng đơn nhưng chỉ đánh giá một lần. */
function reviewLines(order: Schema<"OrderDetail">, reviews: Schema<"OrderReview">[]): ReviewLine[] {
  const lines = new Map<string, ReviewLine>();
  for (const { id, listingId, productName } of order.items) {
    if (!id || !listingId || lines.has(listingId)) continue;
    lines.set(listingId, { orderItemId: id, productName, review: reviews.find((r) => r.listingId === listingId) ?? null });
  }
  return [...lines.values()];
}

export function OrderReviewPanel({ order, reviews }: { order: Schema<"OrderDetail">; reviews: Schema<"OrderReview">[] }) {
  return (
    <section aria-labelledby="danh-gia-don" className="rounded-panel border border-border p-4 md:p-5">
      <h2 id="danh-gia-don" className="mb-3 text-title font-semibold text-ink">Đánh giá sản phẩm</h2>
      <ul className="flex flex-col gap-5">
        {reviewLines(order, reviews).map((line) => (
          <li key={line.orderItemId}>
            <h3 className="mb-1.5 text-small font-semibold text-ink">{line.productName}</h3>
            {line.review ? (
              <div className="text-small text-ink-2">
                <StarRating rating={line.review.rating} />
                {line.review.content && <p className="mt-1 whitespace-pre-line break-words">{line.review.content}</p>}
              </div>
            ) : (
              <ReviewForm orderId={order.id} orderItemId={line.orderItemId} productName={line.productName} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReviewForm({ orderId, orderItemId, productName }: { orderId: string; orderItemId: string; productName: string }) {
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!rating) {
      setError("Vui lòng chọn số sao.");
      return;
    }
    setError("");
    startTransition(async () => {
      const result = await createReview(orderId, { orderItemId, rating, ...(content.trim() ? { content: content.trim() } : {}) });
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-2">
      <fieldset disabled={pending} className="flex">
        <legend className="sr-only">Số sao cho {productName}</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-btn has-focus-visible:outline-2 has-focus-visible:outline-primary">
            <input
              type="radio" name={`sao-${orderItemId}`} value={n} checked={rating === n} onChange={() => setRating(n)}
              className="sr-only" aria-label={`${n} sao`}
            />
            <Star className={cn("size-6", n <= rating ? "fill-warning text-warning" : "text-line-strong")} aria-hidden />
          </label>
        ))}
      </fieldset>
      <textarea
        aria-label={`Nhận xét về ${productName}`} placeholder="Nhận xét (không bắt buộc)" rows={2} maxLength={1000}
        value={content} onChange={(e) => setContent(e.target.value)} disabled={pending}
        className="w-full rounded-btn border border-border px-3 py-2 text-small"
      />
      {error && <p role="alert" className="text-small text-danger">{error}</p>}
      <Button type="submit" disabled={pending} className="w-fit">Gửi đánh giá</Button>
    </form>
  );
}
