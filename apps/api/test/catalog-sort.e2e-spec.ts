import request from "supertest";
import type { Schema } from "@farmery/contract";
import { createTestApp, type TestApp } from "./support";

type Card = Schema<"ProductCard">;

describe("Sắp xếp kết quả tìm kiếm và danh mục (GET /api/products)", () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.app.close());

  const search = async (query: Record<string, string | number | boolean>) =>
    (await request(t.app.getHttpServer()).get("/api/products").query(query).expect(200)).body as {
      items: Card[];
      nextCursor: string | null;
      total: number;
    };

  const prices = (items: Card[]) => items.flatMap((c) => (c.listing ? [c.listing.unitPrice] : []));
  const ascending = (values: (number | string)[]) => [...values].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  it("trả tổng số kết quả không phụ thuộc cỡ trang", async () => {
    const all = await search({ limit: 100 });
    const small = await search({ limit: 5 });
    expect(all.total).toBe(all.items.length);
    expect(small.total).toBe(all.total);
    expect(small.items).toHaveLength(5);
  });

  it("giá tăng dần và giảm dần, sản phẩm chưa có giá nằm cuối", async () => {
    const up = await search({ sort: "price_asc", limit: 100 });
    expect(prices(up.items)).toEqual(ascending(prices(up.items)));
    const down = await search({ sort: "price_desc", limit: 100 });
    expect(prices(down.items)).toEqual(ascending(prices(down.items)).reverse());
    const firstWithout = up.items.findIndex((c) => !c.listing);
    if (firstWithout >= 0) expect(up.items.slice(firstWithout).every((c) => !c.listing)).toBe(true);
  });

  it("giá/kg quy đổi theo khối lượng trong đơn vị bán", async () => {
    const { items } = await search({ sort: "price_per_kg_asc", limit: 100 });
    const perKg = items.flatMap((c) => {
      const unit = c.listing?.saleUnit ?? "";
      const m = unit.match(/(\d+)\s*(kg|g)\b/);
      const kg = unit === "kg" ? 1 : m ? Number(m[1]) / (m[2] === "g" ? 1000 : 1) : null;
      return c.listing && kg ? [c.listing.unitPrice / kg] : [];
    });
    expect(perKg.length).toBeGreaterThan(10);
    expect(perKg).toEqual(ascending(perKg));
  });

  it.each([
    ["harvest_desc", "harvestDate"],
    ["best_before_desc", "bestBefore"],
  ] as const)("%s đưa lô có ngày mới nhất lên trước", async (sort, field) => {
    const { items } = await search({ sort, limit: 100 });
    const dates = items.flatMap((c) => (c.saleBatch ? [c.saleBatch[field]] : []));
    expect(dates.length).toBeGreaterThan(1);
    expect(dates).toEqual(ascending(dates).reverse());
  });

  it("phân trang giữ đúng thứ tự đã sắp", async () => {
    const all = await search({ sort: "price_asc", limit: 100 });
    const first = await search({ sort: "price_asc", limit: 5 });
    const second = await search({ sort: "price_asc", limit: 5, cursor: first.nextCursor! });
    expect([...first.items, ...second.items].map((c) => c.id)).toEqual(all.items.slice(0, 10).map((c) => c.id));
  });

  it("kết hợp với câu tìm và lọc còn hàng", async () => {
    const res = await search({ q: "dau tay", sort: "price_desc", inStock: true, limit: 100 });
    expect(res.total).toBe(res.items.length);
    expect(res.items.every((c) => (c.listing?.available ?? 0) > 0)).toBe(true);
    expect(prices(res.items)).toEqual(ascending(prices(res.items)).reverse());
  });

  it("cách sắp xếp không hợp lệ bị 400", async () => {
    await request(t.app.getHttpServer()).get("/api/products").query({ sort: "ngau-nhien" }).expect(400);
  });
});
