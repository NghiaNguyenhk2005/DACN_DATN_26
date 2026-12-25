import { randomUUID } from "node:crypto";
import request from "supertest";
import { createTestApp, login, type TestApp } from "./support";

const dueIn = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

describe("Đơn thu mua từ Farmery (FR13.1, FR13.2, FR13.3)", () => {
  let t: TestApp;
  let sourcing: string;
  let warehouse: string;
  let seller: string;
  let retail: string;

  beforeAll(async () => {
    t = await createTestApp();
    [sourcing, warehouse, seller, retail] = await Promise.all([
      login(t, "thumua@farmery.vn"),
      login(t, "kho@farmery.vn"),
      login(t, "seller@farmery.vn"),
      login(t, "khachle@example.com"),
    ]);
  });
  afterAll(() => t.app.close());
  beforeEach(() => request(t.http()).post("/api/dev/reset").expect(204));

  const get = (path: string, token: string) =>
    request(t.http()).get(path).auth(token, { type: "bearer" });

  const post = (path: string, token: string, body?: object) => {
    const req = request(t.http())
      .post(path)
      .auth(token, { type: "bearer" })
      .set("Idempotency-Key", randomUUID());
    return body ? req.send(body) : req.send();
  };

  it("nhân viên thu mua lập đơn → nhà cung cấp xác nhận giữ chỗ sản lượng lô → chặn lập vượt", async () => {
    // 1. Sai vai trò không thể lập đơn thu mua hoặc xem danh sách thu mua nội bộ
    await get("/api/admin/purchase-orders", retail).expect(403);
    await post("/api/admin/purchase-orders", seller, {
      batchId: "1001",
      orderedQty: 50,
      unitPrice: 75000,
      deliveryDue: dueIn(14),
    }).expect(403);

    // 2. Nhân viên thu mua lập đơn trên lô 1001 (khai báo 300, đã giữ chỗ seed 60 ở đơn completed)
    const created = (
      await post("/api/admin/purchase-orders", sourcing, {
        batchId: "1001",
        orderedQty: 150,
        unitPrice: 76000,
        deliveryDue: dueIn(14),
        note: "Đơn thu mua kiểm thử FR13.1",
      }).expect(201)
    ).body;

    expect(created).toMatchObject({
      batchId: "1001",
      supplierId: "101",
      orderedQty: 150,
      unitPrice: 76000,
      totalAmount: 11400000,
      status: "sent",
    });

    // 3. Nhà cung cấp thấy đơn mới trong danh sách của mình
    const sellerOrders = (await get("/api/seller/purchase-orders", seller).expect(200)).body;
    expect(sellerOrders.some((po: { id: string }) => po.id === created.id)).toBe(true);

    // 4. Nhà cung cấp xác nhận đơn → chuyển supplier_confirmed và giữ chỗ sản lượng (60 + 150 = 210 / 300)
    const confirmed = (
      await post(`/api/seller/purchase-orders/${created.id}/confirm`, seller).expect(200)
    ).body;
    expect(confirmed.status).toBe("supplier_confirmed");
    expect(confirmed.supplierConfirmedAt).toBeTruthy();

    // Xác nhận lần 2 bị chặn 422 INVALID_STATE
    await post(`/api/seller/purchase-orders/${created.id}/confirm`, seller).expect(422);

    // 5. Lập tiếp đơn mới trên lô 1001 vượt quá sản lượng còn lại (300 - 210 = 90) → 422
    await post("/api/admin/purchase-orders", sourcing, {
      batchId: "1001",
      orderedQty: 100,
      unitPrice: 76000,
      deliveryDue: dueIn(16),
    }).expect(422);

    // 6. Nhân viên thu mua xem danh sách tổng hợp
    const adminOrders = (await get("/api/admin/purchase-orders", sourcing).expect(200)).body;
    expect(adminOrders.length).toBeGreaterThanOrEqual(4);
  });

  it("nhà cung cấp từ chối đơn thu mua và chặn dữ liệu đầu vào không hợp lệ", async () => {
    // Ngày giao quá khứ -> 422
    await post("/api/admin/purchase-orders", sourcing, {
      batchId: "1002",
      orderedQty: 20,
      unitPrice: 80000,
      deliveryDue: "2020-01-01",
    }).expect(422);

    // Lô không tồn tại -> 404
    await post("/api/admin/purchase-orders", sourcing, {
      batchId: "999999",
      orderedQty: 20,
      unitPrice: 80000,
      deliveryDue: dueIn(14),
    }).expect(404);

    // Từ chối đơn đang chờ xác nhận (đơn seed 7003)
    const rejected = (
      await post("/api/seller/purchase-orders/7003/reject", seller, {
        reason: "Vườn đang tạm ngưng thu hoạch do mưa lớn.",
      }).expect(200)
    ).body;
    expect(rejected.status).toBe("cancelled");
    expect(rejected.rejectReason).toBe("Vườn đang tạm ngưng thu hoạch do mưa lớn.");

    // Từ chối lại lần nữa -> 422 INVALID_STATE
    await post("/api/seller/purchase-orders/7003/reject", seller, {}).expect(422);
  });

  it("nhân viên kho nghiệm thu đơn thu mua đã xác nhận và nhập dòng tồn (FR13.2, FR13.3)", async () => {
    // Sai vai trò (khách lẻ / nhà cung cấp) -> 403
    await post("/api/admin/purchase-orders/7002/receive", retail, { acceptedQty: 50 }).expect(403);
    await post("/api/admin/purchase-orders/7002/receive", seller, { acceptedQty: 50 }).expect(403);

    // Chưa xác nhận (7003 ở trạng thái sent) -> 409
    await post("/api/admin/purchase-orders/7003/receive", warehouse, { acceptedQty: 50 }).expect(409);

    // Nghiệm thu vượt sản lượng đặt -> 422
    await post("/api/admin/purchase-orders/7002/receive", warehouse, { acceptedQty: 999 }).expect(422);

    const beforeHoldings = (await get("/api/admin/inventory/holdings?batchId=1002", warehouse).expect(200)).body;
    const beforeOnHand = beforeHoldings.reduce((s: number, h: { qtyOnHand: number }) => s + h.qtyOnHand, 0);

    // Nghiệm thu đơn 7002 (đặt 80): đạt 70, từ chối 5, hao hụt 5
    const received = (
      await post("/api/admin/purchase-orders/7002/receive", warehouse, {
        acceptedQty: 70,
        rejectedQty: 5,
        shrinkageQty: 5,
        note: "Đạt chuẩn, loại 5 hộp dập nhẹ",
      }).expect(200)
    ).body;

    expect(received.status).toBe("completed");
    expect(received.goodsReceipt).toMatchObject({
      acceptedQty: 70,
      rejectedQty: 5,
      shrinkageQty: 5,
      result: "partially_accepted",
    });
    expect(received.goodsReceipt.targetHoldingId).toBeTruthy();

    // Kiểm tra dòng tồn và sổ nhập xuất đã được cập nhật
    const afterHoldings = (await get("/api/admin/inventory/holdings?batchId=1002", warehouse).expect(200)).body;
    const afterOnHand = afterHoldings.reduce((s: number, h: { qtyOnHand: number }) => s + h.qtyOnHand, 0);
    expect(afterOnHand).toBe(beforeOnHand + 70);

    const movements = (
      await get(`/api/admin/inventory/holdings/${received.goodsReceipt.targetHoldingId}/movements`, warehouse).expect(200)
    ).body;
    expect(movements.some((m: { sourceType: string; sourceId: string; quantity: number }) =>
      m.sourceType === "procurement_order" && m.sourceId === "7002" && m.quantity === 70)).toBe(true);

    // Nghiệm thu lại lần 2 -> 409
    await post("/api/admin/purchase-orders/7002/receive", warehouse, { acceptedQty: 10 }).expect(409);
  });
});
