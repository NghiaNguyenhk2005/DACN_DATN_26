import request from "supertest";
import { products } from "@farmery/mock-data";
import { PRISMA_CLIENT, type PrismaClient } from "../src/core/prisma";
import { createTestApp, login, type TestApp } from "./support";

const describePg = process.env.STORAGE === "prisma" ? describe : describe.skip;

const vnDay = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

describePg("Khu nhà cung cấp trên PostgreSQL", () => {
  let t: TestApp;
  let seller: string;
  let staff: string;
  const db = () => t.app.get<PrismaClient>(PRISMA_CLIENT);
  const call = (method: "get" | "post" | "patch", path: string, token: string) =>
    request(t.http())[method](`/api${path}`).auth(token, { type: "bearer" });

  beforeAll(async () => {
    t = await createTestApp();
  }, 60_000);

  afterAll(() => t?.app.close());

  beforeEach(async () => {
    await request(t.http()).post("/api/dev/reset").expect(204);
    seller = await login(t, "seller@farmery.vn");
    staff = await login(t, "kiemduyet@farmery.vn");
  }, 30_000);

  async function declareBatch(productId = "1"): Promise<string> {
    const res = await call("post", "/seller/batches", seller)
      .send({ productId, harvestDate: vnDay(0), bestBefore: vnDay(7), declaredQuantity: 10 })
      .expect(201);
    expect(res.body.traceCode).toBeNull();
    return res.body.id as string;
  }

  async function decide(targetId: string, action: "approve" | "reject", reason?: string): Promise<void> {
    const tasks = await call("get", "/admin/review-tasks?status=open&limit=100", staff).expect(200);
    const task = tasks.body.items.find((x: { targetId: string }) => x.targetId === targetId);
    const res = await call("post", `/admin/review-tasks/${task.id}/${action}`, staff).send(reason ? { reason } : {});
    expect(res.status).toBeLessThan(300);
  }

  it("mọi sản phẩm mẫu trỏ tới nhà cung cấp có thật; hồ sơ công khai trả đủ chứng nhận và sản phẩm", async () => {
    const known = new Set((await db().supplier.findMany({ select: { id: true } })).map((s) => s.id));
    const used = await db().product.findMany({ distinct: ["supplierId"], select: { supplierId: true } });
    expect(used.every((p) => known.has(p.supplierId))).toBe(true);

    for (const id of ["101", "102", "103", "104", "105"]) {
      const res = await request(t.http()).get(`/api/suppliers/${id}`).expect(200);
      expect(res.body.certifications.length).toBeGreaterThan(0);
      expect(res.body.products.length).toBeGreaterThan(0);
    }
  });

  it("chi tiết sản phẩm khớp dữ liệu mẫu: nhà cung cấp, chứng nhận, ảnh, giá sỉ", async () => {
    for (const id of ["1", "2", "15"]) {
      const expected = products.find((p) => p.id === id)!;
      const res = await request(t.http()).get(`/api/products/${id}`).expect(200);
      expect(res.body).toMatchObject({
        supplier: { id: expected.supplier.id, displayName: expected.supplier.displayName, growingRegion: expected.supplier.growingRegion },
        certifications: expected.certifications,
        imageUrls: expected.imageUrls,
        inSeason: expected.inSeason,
        wholesale: expected.wholesale ?? null,
      });
    }
  });

  it("sửa lô chờ duyệt; lô bị từ chối giữ lý do rồi nộp lại được", async () => {
    const id = await declareBatch();
    await call("patch", `/seller/batches/${id}`, seller).send({ declaredQuantity: 25 }).expect(200);
    await decide(id, "reject", "Thiếu nhật ký thu hoạch");
    const rejected = await call("get", `/seller/batches/${id}`, seller).expect(200);
    expect(rejected.body).toMatchObject({ status: "rejected", declaredQuantity: 25, rejectReason: "Thiếu nhật ký thu hoạch", traceCode: null });

    const resent = await call("patch", `/seller/batches/${id}`, seller).send({ declaredQuantity: 12 }).expect(200);
    expect(resent.body).toMatchObject({ status: "pending_review", declaredQuantity: 12, rejectReason: null });
  });

  it("duyệt lô sinh mã truy xuất mở được công khai; thu hồi lưu lý do", async () => {
    const id = await declareBatch();
    await decide(id, "approve");
    const approved = await call("get", `/seller/batches/${id}`, seller).expect(200);
    expect(approved.body.traceCode).toBe(`TRC-${approved.body.batchCode}`);
    expect(approved.body.traceUrl).toContain(approved.body.traceCode);
    await request(t.http()).get(`/api/public/trace/${approved.body.traceCode}`).expect(200);

    await call("post", `/admin/batches/${id}/recall`, staff).send({ reason: "Dư lượng thuốc vượt ngưỡng" }).expect(200);
    const recalled = await call("get", `/seller/batches/${id}`, seller).expect(200);
    expect(recalled.body).toMatchObject({ recallReason: "Dư lượng thuốc vượt ngưỡng", rejectReason: null });
    expect(recalled.body.recalledAt).toBeTruthy();
  });

  it("đính chính nhật ký: dòng cũ thành đã thay thế, dòng mới thì không", async () => {
    const id = await declareBatch();
    const post = (body: object) => call("post", `/seller/batches/${id}/logs`, seller).send({ activityDate: vnDay(0), activity: "care", ...body });
    const first = await post({ description: "Tưới 2 lần" }).expect(201);
    const fix = await post({ description: "Tưới 3 lần", supersedesId: first.body.id }).expect(201);
    expect(fix.body).toMatchObject({ superseded: false, supersedesId: first.body.id, enteredBy: { userId: "201", onBehalf: false } });
    await post({ description: "Tưới 4 lần", supersedesId: first.body.id }).expect(422);

    const logs = await call("get", `/seller/batches/${id}/logs`, seller).expect(200);
    const old = logs.body.find((l: { id: string }) => l.id === first.body.id);
    expect(old).toMatchObject({ superseded: true, supersedesId: null });
  });

  it("chứng nhận: gửi được, chờ duyệt, bị từ chối giữ lý do", async () => {
    const created = await call("post", "/seller/certifications", seller)
      .send({ type: "GlobalGAP", certificateNumber: "GG-PG-1", issuingAuthority: "Control Union", issuedDate: "2026-01-10", expiryDate: "2028-01-10" })
      .expect(201);
    expect(created.body).toMatchObject({ status: "pending_review", valid: false });
    await decide(created.body.id, "reject", "Ảnh chứng từ mờ");
    const list = await call("get", "/seller/certifications", seller).expect(200);
    expect(list.body.find((c: { id: string }) => c.id === created.body.id)).toMatchObject({ status: "rejected", rejectReason: "Ảnh chứng từ mờ" });
  });

  it("sản phẩm mới: gửi duyệt, bị từ chối giữ lý do, sửa rồi gửi lại", async () => {
    const created = await call("post", "/seller/products", seller)
      .send({ categoryId: "13", name: "Mâm xôi thử", unit: "hộp", certifications: ["VietGAP"] })
      .expect(201);
    await decide(created.body.id, "reject", "Thiếu mô tả");
    const mine = async () =>
      (await call("get", "/seller/products", seller).expect(200)).body.find((p: { id: string }) => p.id === created.body.id);
    expect(await mine()).toMatchObject({ status: "rejected", rejectReason: "Thiếu mô tả" });
    await call("patch", `/seller/products/${created.body.id}`, seller).send({ name: "Mâm xôi đã sửa" }).expect(200);
    expect(await mine()).toMatchObject({ status: "pending_review", name: "Mâm xôi đã sửa", rejectReason: null });
  });

  it("đơn thu mua mẫu có sẵn; từ chối giữ lý do sau khi đọc lại", async () => {
    const list = await call("get", "/seller/purchase-orders", seller).expect(200);
    const waiting = list.body.find((o: { status: string }) => o.status === "sent");
    expect(waiting).toMatchObject({ code: "PO-2026-7003", supplierName: "HTX Dâu tây Đà Lạt" });
    await call("post", `/seller/purchase-orders/${waiting.id}/reject`, seller).send({ reason: "Mưa lớn" }).expect(200);
    const after = await call("get", "/seller/purchase-orders", seller).expect(200);
    expect(after.body.find((o: { id: string }) => o.id === waiting.id)).toMatchObject({ status: "cancelled", rejectReason: "Mưa lớn" });
  });

  it("đặt lại dữ liệu demo xóa bản ghi mới tạo và khôi phục bản ghi mẫu", async () => {
    const id = await declareBatch();
    await db().batch.update({ where: { id: 1001n }, data: { status: "hidden" } });
    await request(t.http()).post("/api/dev/reset").expect(204);
    expect(await db().batch.findUnique({ where: { id: BigInt(id) } })).toBeNull();
    expect((await db().batch.findUniqueOrThrow({ where: { id: 1001n } })).status).toBe("approved");
    const next = await declareBatch();
    expect(BigInt(next)).toBeGreaterThan(BigInt(id));
  });

  it("id không có trả 404, lỗi cơ sở dữ liệu không bị đổi thành 404", async () => {
    await request(t.http()).get("/api/suppliers/999999").expect(404);
    await db().$executeRaw`ALTER TABLE catalog.batches ADD CONSTRAINT test_no_update CHECK (declared_quantity <> 77)`;
    try {
      const id = await declareBatch();
      await call("patch", `/seller/batches/${id}`, seller).send({ declaredQuantity: 77 }).expect(500);
    } finally {
      await db().$executeRaw`ALTER TABLE catalog.batches DROP CONSTRAINT test_no_update`;
    }
  });
});
