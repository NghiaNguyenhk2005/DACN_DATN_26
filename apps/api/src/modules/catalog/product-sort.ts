import type { Schema } from "@farmery/contract";
import type { ProductCard } from "./product.repository";

export type ProductSort = Schema<"ProductSort">;

/** Khối lượng (kg) trong đơn vị bán: "hộp 500g" → 0,5; "kg" → 1; không đọc được → null. */
function unitWeightKg(saleUnit: string): number | null {
  const u = saleUnit.toLowerCase().replace(",", ".");
  if (/^\s*kg\s*$/.test(u)) return 1;
  const m = u.match(/(\d+(?:\.\d+)?)\s*(kg|g)\b/);
  if (!m) return null;
  return m[2] === "kg" ? Number(m[1]) : Number(m[1]) / 1000;
}

const time = (date: string | undefined) => (date ? Date.parse(date) : null);

/** Giá trị so sánh, nhỏ đứng trước; null = thiếu dữ liệu. */
const SORT_KEYS: Record<ProductSort, (c: ProductCard) => number | null> = {
  price_asc: (c) => c.listing?.unitPrice ?? null,
  price_desc: (c) => (c.listing ? -c.listing.unitPrice : null),
  price_per_kg_asc: (c) => {
    const kg = c.listing ? unitWeightKg(c.listing.saleUnit) : null;
    return c.listing && kg ? c.listing.unitPrice / kg : null;
  },
  harvest_desc: (c) => {
    const t = time(c.saleBatch?.harvestDate);
    return t === null ? null : -t;
  },
  best_before_desc: (c) => {
    const t = time(c.saleBatch?.bestBefore);
    return t === null ? null : -t;
  },
};

/** Sắp ổn định: bằng nhau thì giữ thứ tự đầu vào, thiếu dữ liệu xuống cuối. */
export function sortCards<T extends ProductCard>(cards: T[], sort: ProductSort): T[] {
  const key = SORT_KEYS[sort];
  return cards
    .map((card) => ({ card, value: key(card) }))
    .sort((a, b) => {
      if (a.value === null || b.value === null) return Number(a.value === null) - Number(b.value === null);
      return a.value - b.value;
    })
    .map((x) => x.card);
}
