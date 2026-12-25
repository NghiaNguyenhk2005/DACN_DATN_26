import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Năm sao chỉ để xem; số sao đọc được bằng trình đọc màn hình. */
export function StarRating({ rating, className }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating.toLocaleString("vi-VN")} trên 5 sao`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-4", n <= Math.round(rating) ? "fill-warning text-warning" : "text-line-strong")} aria-hidden />
      ))}
    </span>
  );
}
