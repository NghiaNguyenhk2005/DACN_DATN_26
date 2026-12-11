import request from "supertest";
import { PaymentService } from "../src/modules/payment/payment.service";
import { PaymentGateway } from "../src/integrations/payment-gateway";
import { addAddress, createTestApp, firstSlot, login, place, setCart, type TestApp } from "./support";

describe("Giao hàng và thanh toán tuần 11", () => {
  let t: TestApp;
  let buyer: string;
  let warehouse: string;
  let ops: string;
  let addressId: string;

  beforeAll(async () => { t = await createTestApp(); });
  afterAll(async () => { await t?.app.close(); });

  beforeEach(async () => {
    await request(t.http()).post("/api/dev/reset").expect(204);
    [buyer, warehouse, ops] = await Promise.all([
      login(t, "khachle@example.com"), login(t, "kho@farmery.vn"), login(t, "vanhanh@farmery.vn"),
    ]);
    addressId = await addAddress(t, buyer);
  });

  const post = (path: string, token: string, body?: object) =>
    request(t.http()).post(`/api${path}`).auth(token, { type: "bearer" }).send(body);

  async function orderOf(quantity: number, paymentOption: "prepaid" | "cod") {
    await setCart(t, buyer, "201", quantity).expect(200);
    const slot = await firstSlot(t, buyer, addressId);
    return (await place(t, buyer, { addressId, ...slot, paymentOption }).expect(201)).body.id as string;
  }

  const advance = (id: string, expectedStatus: string, token: string) =>
    post(`/admin/orders/${id}/advance`, token, { expectedStatus });

  it("OTP có hiệu lực với đúng đơn và dùng một lần khi trả trước từ 2.000.000 đ", async () => {
    const id = await orderOf(17, "prepaid");
    const otherId = await orderOf(16, "prepaid");
    const path = `/orders/${id}/pay`;
    expect((await post(path, buyer).expect(409)).body.code).toBe("PAYMENT_OTP_REQUIRED");
    const otp = (await post(`${path}/otp`, buyer).expect(200)).body;
    const details = { challengeId: otp.challengeId, code: otp.devCode };
    await post(`/orders/${otherId}/pay/confirm`, buyer, details).expect(401);
    await post(`${path}/confirm`, buyer, { ...details, code: otp.devCode === "000000" ? "111111" : "000000" }).expect(401);
    const replayed = await Promise.all([post(`${path}/confirm`, buyer, details), post(`${path}/confirm`, buyer, details)]);
    expect(replayed.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it("kho gộp đơn đóng gói vào chuyến, chỉ vận hành chuyển chặng cuối", async () => {
    const ids = [await orderOf(1, "cod"), await orderOf(1, "cod")];
    for (const id of ids) await advance(id, "paid", warehouse).expect(200);
    await post("/admin/transfer-trips", ops, { orderIds: ids }).expect(403);
    const results = await Promise.all([
      post("/admin/transfer-trips", warehouse, { orderIds: ids }),
      post("/admin/transfer-trips", warehouse, { orderIds: [...ids].reverse() }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const trip = results.find((r) => r.status === 201)!.body;
    await post(`/admin/transfer-trips/${trip.id}/handover`, warehouse).expect(200);
    for (const id of ids) {
      await advance(id, "handed_to_3pl", warehouse).expect(403);
      expect((await advance(id, "handed_to_3pl", ops).expect(200)).body.status).toBe("delivering");
    }
  });

  it("khôi phục giỏ từ đơn hết giữ chỗ mà không cộng lặp khi thử lại", async () => {
    const id = await orderOf(2, "prepaid");
    t.clock.advanceMinutes(16);
    const path = `/orders/${id}/restore-cart`;
    await post(path, await login(t, "khachtuchoi@example.com")).expect(404);
    await setCart(t, buyer, "202", 1).expect(200);
    for (let attempt = 0; attempt < 2; attempt++) {
      const restored = await post(path, buyer).expect(200);
      expect(restored.body.items).toEqual(expect.arrayContaining([
        expect.objectContaining({ listingId: "201", quantity: 2 }),
        expect.objectContaining({ listingId: "202", quantity: 1 }),
      ]));
      expect(restored.body.items).toHaveLength(2);
    }
  });

  it("nhân viên tìm theo mã đơn hoặc số điện thoại và thấy khung giao, phương thức thanh toán", async () => {
    const id = await orderOf(1, "cod");
    const http = request(t.http());
    const detail = (await http.get(`/api/admin/orders/${id}`).auth(ops, { type: "bearer" }).expect(200)).body;
    for (const q of [detail.orderCode.toLowerCase(), detail.address.phone]) {
      const response = await http.get("/api/admin/orders").query({ q }).auth(ops, { type: "bearer" }).expect(200);
      expect(response.body.items).toEqual([expect.objectContaining({
        id, paymentOption: "cod", deliveryDate: detail.deliveryDate, deliverySlot: detail.deliverySlot,
      })]);
    }
    const wrong = await http.get("/api/admin/orders").query({ q: "no order" }).auth(ops, { type: "bearer" }).expect(200);
    expect(wrong.body.items).toHaveLength(0);
  });

  it("chỉ cấp một hóa đơn giả lập khi đơn đã hoàn tất", async () => {
    const id = await orderOf(1, "cod");
    const payment = t.app.get(PaymentService);
    expect(await payment.findInvoice(id)).toBeNull();
    for (const status of ["paid", "packing", "on_trip", "handed_to_3pl", "delivering"]) await advance(id, status, ops).expect(200);
    const results = await Promise.all([advance(id, "delivered", ops), advance(id, "delivered", ops)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const invoice = await payment.findInvoice(id);
    expect(invoice).toMatchObject({ orderId: id, total: 150000 });
    const order = await request(t.http()).get(`/api/orders/${id}`).auth(buyer, { type: "bearer" }).expect(200);
    expect(order.body.invoice).toMatchObject({ lookupCode: invoice?.lookupCode, total: 150000 });
  });

  it("yêu cầu có ảnh; cổng hoàn tiền lỗi giữ nguyên yêu cầu để thử lại", async () => {
    const id = await orderOf(1, "prepaid");
    await post(`/orders/${id}/pay`, buyer).expect(200);
    for (const status of ["paid", "packing", "on_trip", "handed_to_3pl", "delivering"]) await advance(id, status, ops).expect(200);
    const returned = await post(`/orders/${id}/return-request`, buyer, {
      reason: "Hàng bị dập",
      photoUrl: "https://example.test/package.jpg",
    }).expect(201);
    expect(returned.body.status).toBe("disputed");
    const path = `/admin/orders/${id}/return-request/resolve`;
    await post(path, warehouse, { decision: "full_refund" }).expect(403);
    const gateway = jest.spyOn(t.app.get(PaymentGateway), "refund").mockResolvedValueOnce({ status: "failed", reference: null });
    try {
      await post(path, ops, { decision: "full_refund" }).expect(409);
      expect((await post(path, ops, { decision: "full_refund" }).expect(200)).body.status).toBe("returned");
      await post(path, ops, { decision: "full_refund" }).expect(409);
      expect(gateway).toHaveBeenCalledTimes(2);
    } finally {
      gateway.mockRestore();
    }
  });
});
