import request from "supertest";
import { maskName } from "../src/modules/engagement/engagement.service";
import { addAddress, createTestApp, firstSlot, login, place, setCart, type TestApp } from "./support";

const TIMEOUT = 60_000;

describe("Đánh giá sau đơn và mua lại (FR5.5, FR5.6)", () => {
  let t: TestApp;
  let buyer: string;
  let other: string;
  let warehouse: string;
  let ops: string;
  let addressId: string;

  beforeAll(async () => { t = await createTestApp(); }, TIMEOUT);
  afterAll(async () => { await t?.app.close(); });
  beforeEach(async () => {
    await request(t.http()).post("/api/dev/reset").expect(204);
    [buyer, other, warehouse, ops] = await Promise.all([
      login(t, "khachle@example.com"), login(t, "khachtuchoi@example.com"), login(t, "kho@farmery.vn"), login(t, "vanhanh@farmery.vn"),
    ]);
    addressId = await addAddress(t, buyer);
  }, TIMEOUT);

  const get = (path: string, token?: string) => {
    const req = request(t.http()).get(`/api${path}`);
    return token ? req.auth(token, { type: "bearer" }) : req;
  };
  const post = (path: string, token: string, body?: object) =>
    request(t.http()).post(`/api${path}`).auth(token, { type: "bearer" }).send(body);

  async function orderOf(lines: Record<string, number>): Promise<string> {
    for (const [listingId, quantity] of Object.entries(lines)) await setCart(t, buyer, listingId, quantity).expect(200);
    const slot = await firstSlot(t, buyer, addressId);
    return (await place(t, buyer, { addressId, ...slot, paymentOption: "cod" }).expect(201)).body.id as string;
  }

  async function complete(id: string): Promise<void> {
    for (const [status, token] of [
      ["paid", warehouse], ["packing", warehouse], ["on_trip", warehouse], ["handed_to_3pl", ops], ["delivering", ops], ["delivered", ops],
    ] as const) {
      await post(`/admin/orders/${id}/advance`, token, { expectedStatus: status }).expect(200);
    }
  }

  const detail = async (id: string) => (await get(`/orders/${id}`, buyer).expect(200)).body;
  const productOf = async (listingId: string) => (await get("/products?limit=100").expect(200)).body.items
    .find((p: { listing?: { id: string } }) => p.listing?.id === listingId).id as string;

  it("đánh giá được khi đơn hoàn tất, hiện ở trang sản phẩm với tên đã che và điểm trung bình", async () => {
    const id = await orderOf({ "201": 1 });
    const item = (await detail(id)).items[0];
    const early = await post(`/orders/${id}/reviews`, buyer, { orderItemId: item.id, rating: 5 }).expect(422);
    expect(early.body.code).toBe("ORDER_NOT_COMPLETED");
    await complete(id);

    await post(`/orders/${id}/reviews`, other, { orderItemId: item.id, rating: 1 }).expect(404);
    await post(`/orders/${id}/reviews`, buyer, { orderItemId: "999999", rating: 4 }).expect(404);
    const created = await post(`/orders/${id}/reviews`, buyer, { orderItemId: item.id, rating: 4, content: "  Dâu tươi  " }).expect(201);
    expect(created.body).toMatchObject({ orderItemId: item.id, listingId: "201", rating: 4, content: "Dâu tươi" });
    expect((await get(`/orders/${id}/reviews`, buyer).expect(200)).body).toEqual([created.body]);
    await get(`/orders/${id}/reviews`, other).expect(404);

    const productId = await productOf("201");
    const shown = (await get(`/products/${productId}/reviews`).expect(200)).body;
    expect(shown).toMatchObject({ averageRating: 4, reviewCount: 1, nextCursor: null });
    expect(shown.items[0]).toMatchObject({ rating: 4, content: "Dâu tươi", buyerName: "K*** Anh" });
    expect(JSON.stringify(shown)).not.toContain("Trần");
  }, TIMEOUT);

  it("mỗi sản phẩm của đơn chỉ đánh giá một lần, kể cả gửi song song; đơn khác thì tính tiếp vào trung bình", async () => {
    const first = await orderOf({ "201": 1 });
    await complete(first);
    const item = (await detail(first)).items[0];
    const send = () => post(`/orders/${first}/reviews`, buyer, { orderItemId: item.id, rating: 5 });
    const results = await Promise.all([send(), send(), send()]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    expect(results.find((r) => r.status === 409)!.body.code).toBe("REVIEW_EXISTS");

    const second = await orderOf({ "201": 1 });
    await complete(second);
    await post(`/orders/${second}/reviews`, buyer, { orderItemId: (await detail(second)).items[0].id, rating: 2 }).expect(201);
    const productId = await productOf("201");
    const page = (await get(`/products/${productId}/reviews?limit=1`).expect(200)).body;
    expect(page).toMatchObject({ averageRating: 3.5, reviewCount: 2, nextCursor: "1" });
    expect(page.items.map((r: { rating: number }) => r.rating)).toEqual([2]);
    expect((await get(`/products/${productId}/reviews?limit=1&cursor=1`).expect(200)).body).toMatchObject({ nextCursor: null, items: [{ rating: 5 }] });
  }, TIMEOUT);

  it("chặn số sao ngoài 1 đến 5; sản phẩm chưa có đánh giá trả trung bình null", async () => {
    const id = await orderOf({ "201": 1 });
    const { id: orderItemId } = (await detail(id)).items[0];
    for (const rating of [0, 6, 4.5]) await post(`/orders/${id}/reviews`, buyer, { orderItemId, rating }).expect(400);
    expect((await get(`/products/${await productOf("202")}/reviews`).expect(200)).body).toEqual({
      averageRating: null, reviewCount: 0, items: [], nextCursor: null,
    });
    await get("/products/999999/reviews").expect(404);
  }, TIMEOUT);

  it("mua lại đưa đủ món vào giỏ, gọi lại không cộng lặp, đơn của người khác trả 404", async () => {
    const id = await orderOf({ "201": 2, "202": 1 });
    expect((await get("/cart", buyer).expect(200)).body.items).toEqual([]);
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await post(`/orders/${id}/rebuy`, buyer).expect(200);
      expect(res.body).toMatchObject({ skipped: [], reduced: [] });
      expect(res.body.cart.items.map((i: { listingId: string; quantity: number }) => [i.listingId, i.quantity]).sort()).toEqual([["201", 2], ["202", 1]]);
    }
    await post(`/orders/${id}/rebuy`, other).expect(404);
  }, TIMEOUT);

  it("mua lại khi kho không còn đủ: lấy phần còn lại và báo món thiếu, món hết thì bỏ qua", async () => {
    const id = await orderOf({ "201": 3, "202": 1 });
    const available = async (listingId: string) => (await get(`/products/${await productOf(listingId)}`).expect(200)).body.listing.available as number;
    const leave = async (listingId: string, rest: number) => orderOf({ [listingId]: (await available(listingId)) - rest });
    await request(t.http()).put("/api/admin/settings").auth(await login(t, "chu@farmery.vn"), { type: "bearer" }).send({ codMaxAmount: 1_000_000_000 }).expect(200);
    await leave("201", 1);
    await leave("202", 0);
    const res = await post(`/orders/${id}/rebuy`, buyer).expect(200);
    expect(res.body.reduced).toEqual([expect.objectContaining({ wanted: 3, added: 1 })]);
    expect(res.body.skipped).toEqual([expect.objectContaining({ reason: "out_of_stock" })]);
    expect(res.body.cart.items).toHaveLength(1);
  }, TIMEOUT);

  it("che tên người đánh giá", () => {
    expect(maskName("Trần Minh Anh")).toBe("T*** Anh");
    expect(maskName(" An ")).toBe("A***");
  });
});
