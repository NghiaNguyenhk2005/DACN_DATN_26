import type { Schema } from "@farmery/contract";

type StockHolding = Schema<"StockHolding">;

const SOON_DAYS = 3;
const DAY_MS = 86_400_000;
/** Số ngày từ hôm nay (giờ Việt Nam, cùng cách dữ liệu mẫu và API tính ngày) tới ngày `date` dạng YYYY-MM-DD. */
export const daysLeft = (date: string, now: Date = new Date()) => {
  const today = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  return Math.round((Date.parse(`${date.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
};
export const expiringSoon = (r: StockHolding) => r.qtyOnHand > 0 && daysLeft(r.bestBefore) <= SOON_DAYS;

/** Lọc nhanh tồn kho, giữ trên URL `/kho?loc=<key>`. */
export const QUICK_FILTERS: { key: string; label: string; match: (r: StockHolding) => boolean }[] = [
  { key: "tat-ca", label: "Tất cả", match: () => true },
  { key: "sap-het-han", label: "Sắp hết hạn", match: expiringSoon },
  { key: "het-hang", label: "Hết hàng", match: (r) => r.qtyOnHand === 0 },
  { key: "da-khoa", label: "Đã khóa", match: (r) => r.isLocked },
];
