import type { Schema } from "@farmery/contract";

/** Yêu cầu báo giá đang chờ chính nhà cung cấp: chưa báo giá, hoặc khách đã ký và tới lượt mình ký. */
export function quoteNeedsSupplier(q: Schema<"QuoteRequest">): boolean {
  return q.status === "sent" || (q.status === "accepted" && !!q.contract?.buyerSignedAt && !q.contract.supplierSignedAt);
}
