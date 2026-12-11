import { randomUUID } from "node:crypto";
import request from "supertest";
import { createTestApp, login, type TestApp } from "./support";

describe("Vòng đời lô và sản phẩm: thu hồi lô (FR13.6), sửa/rút lô, gửi duyệt lại sản phẩm", () => {
  let t: TestApp;
  let seller: string;
  let mod: string;
  let warehouse: string;

  beforeAll(async () => {
    t = await createTestApp();
    [seller, mod, warehouse] = await Promise.all([
      login(t, "seller@farmery.vn"),
      login(t, "kiemduyet@farmery.vn"),
      login(t, "kho@farmery.vn"),
    ]);
  });
  afterAll(() => t.app.close());
  beforeEach(() => request(t.http()).post("/api/dev/reset").expect(204));

  const get = (path: string, token?: string) => {
    const r = request(t.http()).get(path);
    return token ? r.auth(token, { type: "bearer" }) : r;
  };
  const post = (path: string, token: string, body?: object) =>
    request(t.http()).post(path).auth(token, { type: "bearer" }).set("Idempotency-Key", randomUUID()).send(body ?? {});
  const patch = (path: string, token: string, body: object) =>
    request(t.http()).patch(path).auth(token, { type: "bearer" }).send(body);

  it("thu hồi lô kèm lý do riêng (FR13.6), khóa các dòng tồn và hiện đúng trên truy xuất QR", async () => {
    const reason = "Phát hiện dư lượng bảo vệ thực vật vượt ngưỡng cho phép.";
    const recalled = (await post("/api/admin/batches/1001/recall", mod, { reason }).expect(200)).body;

    expect(recalled.recalledAt).toBeTruthy();
    expect(recalled.recallReason).toBe(reason);
    expect(recalled.rejectReason).toBeNull();

    // Thu hồi lần 2 -> 409
    await post("/api/admin/batches/1001/recall", mod, { reason }).expect(409);

    // Kiểm tra dòng tồn của lô đã bị khóa
    const holdings = (await get("/api/admin/inventory/holdings?batchId=1001", warehouse).expect(200)).body;
    expect(holdings.length).toBeGreaterThan(0);
    expect(holdings.every((h: { isLocked: boolean }) => h.isLocked === true)).toBe(true);

    // Trang truy xuất công khai hiện đúng lý do thu hồi
    const trace = (await get(`/api/public/trace/${recalled.traceCode}`).expect(200)).body;
    expect(trace.recall).toMatchObject({
      recalled: true,
      reason,
    });
  });

  it("sửa hoặc rút lô đang chờ duyệt; lô bị từ chối nộp lại giữ nhật ký", async () => {
    const batch = (
      await post("/api/seller/batches", seller, {
        productId: "1",
        harvestDate: "2026-12-10",
        bestBefore: "2026-12-18",
        declaredQuantity: 50,
      }).expect(201)
    ).body;

    // Ghi 1 dòng nhật ký canh tác
    await post(`/api/seller/batches/${batch.id}/logs`, seller, {
      activityDate: "2026-12-01",
      activity: "care",
      description: "Tưới nhỏ giọt buổi sáng",
    }).expect(201);

    // Sửa lô đang chờ duyệt
    const edited = (
      await patch(`/api/seller/batches/${batch.id}`, seller, { declaredQuantity: 65 }).expect(200)
    ).body;
    expect(edited.declaredQuantity).toBe(65);
    expect(edited.status).toBe("pending_review");

    // Kiểm duyệt từ chối lô
    const tasks = (await get("/api/admin/review-tasks?type=batch&status=open", mod).expect(200)).body.items;
    const task = tasks.find((tk: { title: string }) => tk.title.includes(batch.batchCode));
    expect(task).toBeDefined();
    await post(`/api/admin/review-tasks/${task.id}/reject`, mod, { reason: "Cần cập nhật lại hạn sử dụng." }).expect(200);

    // Nộp lại lô bị từ chối: chuyển lại pending_review và giữ nguyên nhật ký
    const resubmitted = (
      await patch(`/api/seller/batches/${batch.id}`, seller, { bestBefore: "2026-12-20" }).expect(200)
    ).body;
    expect(resubmitted.status).toBe("pending_review");
    expect(resubmitted.rejectReason).toBeNull();
    const logs = (await get(`/api/seller/batches/${batch.id}/logs`, seller).expect(200)).body;
    expect(logs.length).toBe(1);

    // Rút lô đang chờ duyệt -> hidden
    const withdrawn = (await post(`/api/seller/batches/${batch.id}/withdraw`, seller, {}).expect(200)).body;
    expect(withdrawn.status).toBe("hidden");
  });

  it("sản phẩm bị từ chối hiện lý do, sửa rồi gửi duyệt lại", async () => {
    const created = (
      await post("/api/seller/products", seller, {
        categoryId: "11",
        name: "Dâu tây thử nghiệm",
        unit: "hộp 500g",
        description: "Mô tả sản phẩm ban đầu",
      }).expect(201)
    ).body;

    const tasks = (await get("/api/admin/review-tasks?type=product&status=open", mod).expect(200)).body.items;
    const task = tasks.find((tk: { title: string }) => tk.title.includes("Dâu tây thử nghiệm"));
    expect(task).toBeDefined();

    await post(`/api/admin/review-tasks/${task.id}/reject`, mod, { reason: "Tên sản phẩm chưa nêu rõ vùng trồng." }).expect(200);

    const sellerProducts = (await get("/api/seller/products", seller).expect(200)).body;
    const rejectedProduct = sellerProducts.find((p: { id: string }) => p.id === created.id);
    expect(rejectedProduct.status).toBe("rejected");
    expect(rejectedProduct.rejectReason).toBe("Tên sản phẩm chưa nêu rõ vùng trồng.");

    const resubmitted = (
      await patch(`/api/seller/products/${created.id}`, seller, { name: "Dâu tây Đà Lạt thử nghiệm" }).expect(200)
    ).body;
    expect(resubmitted.status).toBe("pending_review");
    expect(resubmitted.name).toBe("Dâu tây Đà Lạt thử nghiệm");
    expect(resubmitted.rejectReason).toBeNull();
  });
});
