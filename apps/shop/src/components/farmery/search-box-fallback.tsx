"use client";

import { cn } from "@/lib/utils";
import { useCompactHeader, useSellerArea } from "./header-actions";

/** Chỗ giữ của ô tìm kiếm, ẩn đúng ở những trang ô tìm kiếm cũng ẩn để đầu trang không xô lệch. */
export function SearchBoxFallback() {
  const compact = useCompactHeader();
  const sellerArea = useSellerArea();
  return (
    <div
      className={cn(
        "order-last h-11 w-full rounded-search border border-border bg-surface md:order-none md:max-w-[520px] md:flex-1",
        (compact || sellerArea) && "max-md:hidden",
      )}
    />
  );
}
