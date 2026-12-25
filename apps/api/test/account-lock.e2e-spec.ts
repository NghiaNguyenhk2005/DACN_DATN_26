import request from "supertest";
import { createTestApp, login, type TestApp } from "./support";

const TIMEOUT = 60_000;
const BUYER = "202";

describe("Khóa và mở khóa tài khoản (FR10.1)", () => {
  let t: TestApp;
  let owner: string;

  beforeAll(async () => { t = await createTestApp(); }, TIMEOUT);
  afterAll(async () => { await t?.app.close(); });
  beforeEach(async () => {
    await request(t.http()).post("/api/dev/reset").expect(204);
    owner = await login(t, "chu@farmery.vn");
  }, TIMEOUT);

  const get = (path: string, token = owner) => request(t.http()).get(`/api${path}`).auth(token, { type: "bearer" });
  const post = (path: string, body: object, token = owner) =>
    request(t.http()).post(`/api${path}`).auth(token, { type: "bearer" }).send(body);
  const tryLogin = async (email: string) => {
    const otp = (await request(t.http()).post("/api/auth/otp").send({ email }).expect(200)).body;
    return request(t.http()).post("/api/auth/login").send({ challengeId: otp.challengeId, code: otp.devCode });
  };

  it("khóa thì phiên đang mở bị từ chối và không đăng nhập được; mở khóa thì phải đăng nhập lại, phiên cũ không sống lại", async () => {
    const buyer = await login(t, "khachle@example.com");
    const locked = await post(`/admin/users/${BUYER}/lock`, { reason: "Đặt đơn ảo nhiều lần" }).expect(200);
    expect(locked.body).toMatchObject({
      id: BUYER, status: "locked",
      lock: { reason: "Đặt đơn ảo nhiều lần", lockedBy: "Chủ nền tảng", lockedAt: t.clock.now().toISOString() },
    });

    for (const path of ["/me", "/cart", "/orders"]) expect((await get(path, buyer).expect(401)).body.code).toBe("ACCOUNT_LOCKED");
    const denied = await tryLogin("khachle@example.com");
    expect(denied.status).toBe(403);
    expect(denied.body).toMatchObject({ code: "ACCOUNT_LOCKED", detail: expect.stringContaining("Đặt đơn ảo nhiều lần") });
    expect((await tryLogin("khach@example.com")).status).toBe(403);

    const unlocked = await post(`/admin/users/${BUYER}/unlock`, { reason: "Đã xác minh lại" }).expect(200);
    expect(unlocked.body).toMatchObject({ status: "active", lock: null });
    expect((await get("/me", buyer).expect(401)).body.code).toBe("UNAUTHENTICATED");
    const again = await tryLogin("khachle@example.com");
    expect(again.status).toBe(200);
    await get("/me", again.body.accessToken).expect(200);
  }, TIMEOUT);

  it("chặn khóa trùng, mở khi chưa khóa, tự khóa mình, tài khoản không có và lý do trống", async () => {
    const results = await Promise.all([1, 2].map(() => post(`/admin/users/${BUYER}/lock`, { reason: "Vi phạm" })));
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await post("/admin/users/203/unlock", { reason: "Nhầm" }).expect(409)).body.code).toBe("ACCOUNT_NOT_LOCKED");
    expect((await post("/admin/users/306/lock", { reason: "Tự khóa" }).expect(422)).body.code).toBe("CANNOT_LOCK_SELF");
    await post("/admin/users/999999/lock", { reason: "Không có" }).expect(404);
    await post("/admin/users/203/lock", { reason: "    " }).expect(400);
  }, TIMEOUT);

  it("chỉ quản trị viên được xem danh sách và khóa", async () => {
    for (const email of ["vanhanh@farmery.vn", "khachle@example.com"]) {
      const token = await login(t, email);
      await get("/admin/users", token).expect(403);
      await post("/admin/users/203/lock", { reason: "Không đủ quyền" }, token).expect(403);
    }
  }, TIMEOUT);

  it("danh sách phân trang, tìm theo tên hoặc email, lọc theo trạng thái", async () => {
    const first = (await get("/admin/users?limit=2").expect(200)).body;
    expect(first.items.map((a: { id: string }) => a.id)).toEqual(["201", "202"]);
    const second = (await get(`/admin/users?limit=2&cursor=${first.nextCursor}`).expect(200)).body;
    expect(second.items.map((a: { id: string }) => a.id)).toEqual(["203", "204"]);
    const byEmail = (await get("/admin/users?q=KHACHSI").expect(200)).body.items;
    expect(byEmail).toEqual([expect.objectContaining({ id: "204", email: "khachsi@example.com", status: "active", lock: null })]);
    expect((await get("/admin/users?q=greenmart").expect(200)).body.items).toHaveLength(1);
    expect((await get("/admin/users?status=locked").expect(200)).body.items).toEqual([]);
    await post("/admin/users/203/lock", { reason: "Từ chối nhận hàng" }).expect(200);
    expect((await get("/admin/users?status=locked").expect(200)).body.items.map((a: { id: string }) => a.id)).toEqual(["203"]);
  }, TIMEOUT);
});
