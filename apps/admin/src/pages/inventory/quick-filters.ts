import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";

type StockHolding = Schema<"StockHolding">;

const SOON_DAYS = 3;
export const daysLeft = (date: string) => dayjs(date).diff(dayjs().startOf("day"), "day");
export const expiringSoon = (r: StockHolding) => r.qtyOnHand > 0 && daysLeft(r.bestBefore) <= SOON_DAYS;

/** Lọc nhanh tồn kho, giữ trên URL `/kho?loc=<key>`. */
export const QUICK_FILTERS: { key: string; label: string; match: (r: StockHolding) => boolean }[] = [
  { key: "tat-ca", label: "Tất cả", match: () => true },
  { key: "sap-het-han", label: "Sắp hết hạn", match: expiringSoon },
  { key: "het-hang", label: "Hết hàng", match: (r) => r.qtyOnHand === 0 },
  { key: "da-khoa", label: "Đã khóa", match: (r) => r.isLocked },
];
