import request from "supertest";
import type { TestApp } from "../support";
import { InventoryService } from "../../src/modules/inventory/inventory.service";
import { ProductRepository, type ProductCard } from "../../src/modules/catalog/product.repository";
import { ProductEmbeddingIndex } from "../../src/modules/catalog/search/product-embedding-index";
import { SIMILAR_LABELS } from "./labels";

export interface SimilarScore {
  productId: string;
  returned: string[];
  /** Trúng / k, với k = min(5, số tương tự hợp lệ). */
  precisionAt5: number;
}

export interface SimilarSummary {
  products: number;
  precisionAt5: number;
  /** Tỷ lệ sản phẩm nhận đủ 5 gợi ý. */
  fullLists: number;
  /** Tỷ lệ gợi ý còn hàng (tồn khả dụng > 0). */
  inStock: number;
}

export async function runSimilar(t: TestApp): Promise<{ scores: SimilarScore[]; summary: SimilarSummary }> {
  const scores: SimilarScore[] = [];
  let shown = 0;
  let stocked = 0;
  for (const [productId, valid] of Object.entries(SIMILAR_LABELS)) {
    const res = await request(t.http()).get(`/api/products/${productId}`).expect(200);
    const similar = res.body.similar as { id: string; listing?: { available: number } | null }[];
    const rel = new Set(valid);
    const k = Math.min(5, rel.size);
    scores.push({
      productId,
      returned: similar.map((s) => s.id),
      precisionAt5: similar.slice(0, k).filter((s) => rel.has(s.id)).length / k,
    });
    shown += similar.length;
    stocked += similar.filter((s) => (s.listing?.available ?? 0) > 0).length;
  }
  const mean = scores.reduce((a, s) => a + s.precisionAt5, 0) / scores.length;
  return {
    scores,
    summary: {
      products: scores.length,
      precisionAt5: mean,
      fullLists: scores.filter((s) => s.returned.length >= 5).length / scores.length,
      inStock: shown ? stocked / shown : 1,
    },
  };
}

/** Chế độ đo sản phẩm tương tự: chỉ cùng danh mục (không vector), chỉ láng giềng vector, bản chốt (vector rồi bù cùng danh mục). */
export type SimilarMode = "category" | "vector" | "hybrid";

/**
 * Bản sao logic `CatalogService.similarTo` nhưng cho chọn chế độ và độ dài danh sách, chỉ dùng trong chế độ đo
 * (API vẫn trả 5). Spec đối chiếu bản "hybrid" ở độ dài 5 với `similar` của API để bản sao không lệch mã thật.
 */
export async function similarList(t: TestApp, productId: string, mode: SimilarMode, limit: number): Promise<string[]> {
  const products = t.app.get(ProductRepository, { strict: false });
  const index = t.app.get(ProductEmbeddingIndex, { strict: false });
  const availability = await t.app.get(InventoryService, { strict: false }).availabilityByListing();
  const detail = await products.findById(productId);
  const categoryId = (detail as { categoryId?: string } | null)?.categoryId ?? "";
  const inStock = (c: ProductCard) => !c.listing || (availability.get(c.listing.id) ?? 0) > 0;
  const picked: string[] = [];
  const ids = new Set<string>([productId]);
  if (mode !== "category" && index.ready) {
    const ranked = index.neighbors(productId, limit * 3, index.minSimSimilar).map((h) => h.productId);
    if (ranked.length) {
      const { items } = await products.search({ rankedIds: ranked, limit: ranked.length });
      for (const card of items) {
        if (picked.length >= limit) break;
        if (inStock(card)) {
          picked.push(card.id);
          ids.add(card.id);
        }
      }
    }
  }
  if (mode !== "vector" && picked.length < limit) {
    for (const card of await products.findSimilar(categoryId, productId, 50)) {
      if (picked.length >= limit) break;
      if (!ids.has(card.id) && inStock(card)) {
        picked.push(card.id);
        ids.add(card.id);
      }
    }
  }
  return picked;
}
