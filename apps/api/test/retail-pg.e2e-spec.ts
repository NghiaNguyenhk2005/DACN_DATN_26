import request from "supertest";
import { PRISMA_CLIENT, type PrismaClient } from "../src/core/prisma";
import { addAddress, createTestApp, firstSlot, login, place, setCart, type TestApp } from "./support";

const describePg = process.env.STORAGE === "prisma" ? describe : describe.skip;
const listing = "201";

describePg("Đặt đơn trên PostgreSQL", () => {
  let t: TestApp;
  const db = () => t.app.get<PrismaClient>(PRISMA_CLIENT);
  const get = (path: string, token: string) => request(t.http()).get(path).auth(token, { type: "bearer" });

  beforeAll(async () => {
    process.env.LOADTEST_BUYERS = "10";
    t = await createTestApp();
  }, 60_000);

  afterAll(async () => {
    await t?.app.close();
    delete process.env.LOADTEST_BUYERS;
  });

  beforeEach(async () => {
    await request(t.http()).post("/api/dev/reset").expect(204);
  });

  async function prepare(email: string, quantity = 1) {
    const token = await login(t, email);
    const addressId = await addAddress(t, token);
    await setCart(t, token, listing, quantity).expect(200);
    const slot = await firstSlot(t, token, addressId);
    return { token, body: { addressId, ...slot, paymentOption: "cod" } };
  }

  it("giỏ và đơn giữ nguyên qua lần khởi động lại máy chủ", async () => {
    const buyer = await prepare("khachle@example.com", 0.125);
    await t.app.close();
    t = await createTestApp();

    const token = await login(t, "khachle@example.com");
    const cart = await get("/api/cart", token).expect(200);
    expect(cart.body.items[0].quantity).toBe(0.125);
    const response = await place(t, token, buyer.body).expect(201);
    await t.app.close();
    t = await createTestApp();

    const order = await get(`/api/orders/${response.body.id}`, await login(t, "khachle@example.com")).expect(200);
    expect(order.body).toMatchObject(response.body);
    expect(await db().order.count({ where: { id: BigInt(order.body.id) } })).toBe(1);
  }, 60_000);

  it("10 khách cùng giành một đơn vị tồn cuối qua HTTP", async () => {
    await db().stockHolding.updateMany({ where: { listingId: BigInt(listing) }, data: { qtyOnHand: 0 } });
    const holding = await db().stockHolding.findFirstOrThrow({ where: { listingId: BigInt(listing) } });
    await db().stockHolding.update({ where: { id: holding.id }, data: { qtyOnHand: 1, isLocked: false } });
    const buyers = await Promise.all(Array.from({ length: 10 }, (_, i) =>
      prepare(`loadtest-buyer-${String(i + 1).padStart(3, "0")}@loadtest.example`),
    ));
    const results = await Promise.all(buyers.map(({ token, body }) => place(t, token, body)));
    expect(results.map((r) => r.status).sort()).toEqual([201, ...Array(9).fill(409)]);
    expect(results.filter((r) => r.status === 409).every((r) => r.body.code === "STOCK_CONFLICT")).toBe(true);
    expect(await db().order.count()).toBe(1);
    const final = await db().stockHolding.findUniqueOrThrow({ where: { id: holding.id } });
    expect([Number(final.qtyOnHand), Number(final.qtyReserved)]).toEqual([0, 0]);
  }, 60_000);

  it("lỗi ghi đơn giữa giao dịch hoàn nguyên tồn, thanh toán và giữ giỏ để thử lại", async () => {
    const buyer = await prepare("khachle@example.com");
    const before = await db().stockHolding.findMany({ where: { listingId: BigInt(listing) }, orderBy: { id: "asc" } });
    await db().$executeRaw`ALTER TABLE retail.orders ADD CONSTRAINT test_reject_cod CHECK (payment_option <> 'cod')`;
    try {
      await place(t, buyer.token, buyer.body).expect(500);
      expect(await db().order.count()).toBe(0);
      expect(await db().payment.count({ where: { sourceType: "retail_order" } })).toBe(0);
      expect(await db().stockHolding.findMany({ where: { listingId: BigInt(listing) }, orderBy: { id: "asc" } })).toEqual(before);
      expect((await get("/api/cart", buyer.token).expect(200)).body.items).toHaveLength(1);
    } finally {
      await db().$executeRaw`ALTER TABLE retail.orders DROP CONSTRAINT test_reject_cod`;
    }
    await place(t, buyer.token, buyer.body).expect(201);
  }, 60_000);
});
