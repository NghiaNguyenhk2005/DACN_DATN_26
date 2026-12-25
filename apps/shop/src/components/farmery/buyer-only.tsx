"use client";

import { useSellerArea } from "./header-actions";

/** Ẩn phần chỉ dành cho người mua (thanh giao hàng, danh mục, footer) khi ở khu nhà cung cấp. */
export function BuyerOnly({ children }: { children: React.ReactNode }) {
  return useSellerArea() ? null : <>{children}</>;
}
