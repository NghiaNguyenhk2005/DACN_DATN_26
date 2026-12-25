import request from "supertest";
import { totpCode } from "./totp-helper";
import { addAddress, createTestApp, firstSlot, login, place, setCart, type TestApp } from "./support";

describe("TOTP tùy chọn cho khách và nhà cung cấp (FR1.7)", () => {
  let t: TestApp;
  const EMAIL = "khachle@example.com";

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(async () => {
    await t?.app.close();
  });
  beforeEach(async () => {
    await request(t.http()).post("/api/dev/reset").expect(204);
  });

  const api = (method: "get" | "post" | "delete", path: string, token?: string, body?: object) => {
    const req = request(t.http())[method](`/api${path}`);
    if (token) req.auth(token, { type: "bearer" });
    return body ? req.send(body) : req;
  };
  const challenge = async (email = EMAIL) => (await api("post", "/auth/otp", undefined, { email }).expect(200)).body as { challengeId: string; devCode: string };
  const loginWith = async (totpCode?: string, c?: { challengeId: string; devCode: string }) => {
    const ch = c ?? (await challenge());
    return api("post", "/auth/login", undefined, { challengeId: ch.challengeId, code: ch.devCode, ...(totpCode ? { totpCode } : {}) });
  };

  /** Bật TOTP cho khách lẻ; trả token, URI và mã đã dùng để xác nhận (bước thời gian hiện tại). */
  async function enable() {
    const token = await login(t, EMAIL);
    const c = await challenge();
    const uri = (await api("post", "/me/totp/setup", token, { challengeId: c.challengeId, code: c.devCode }).expect(200)).body.provisioningUri as string;
    await api("post", "/me/totp/confirm", token, { code: totpCode(uri, t.clock.now()) }).expect(204);
    return { token, uri };
  }

  it("TC-69: bật bằng mã QR rồi đăng nhập: thiếu mã, sai mã, dùng lại mã, đúng mã", async () => {
    await api("post", "/me/totp/setup", undefined, { challengeId: "00000000-0000-4000-8000-000000000000", code: "123456" }).expect(401);
    const token = await login(t, EMAIL);
    expect((await api("get", "/me", token).expect(200)).body.totpEnabled).toBe(false);

    const other = await challenge("khachsi@example.com");
    await api("post", "/me/totp/setup", token, { challengeId: other.challengeId, code: other.devCode }).expect(403);

    const c = await challenge();
    const uri = (await api("post", "/me/totp/setup", token, { challengeId: c.challengeId, code: c.devCode }).expect(200)).body.provisioningUri as string;
    expect(uri).toMatch(/^otpauth:\/\/totp\/Farmery:/);
    await api("post", "/me/totp/confirm", token, { code: "000000" }).expect(422);
    const firstCode = totpCode(uri, t.clock.now());
    await api("post", "/me/totp/confirm", token, { code: firstCode }).expect(204);
    expect((await api("get", "/me", token).expect(200)).body.totpEnabled).toBe(true);
    const again = await challenge();
    expect((await api("post", "/me/totp/setup", token, { challengeId: again.challengeId, code: again.devCode })).status).toBe(409);

    const ch = await challenge();
    const missing = await loginWith(undefined, ch);
    expect(missing.status).toBe(401);
    expect(missing.body.code).toBe("TOTP_REQUIRED");
    expect(missing.body.accessToken).toBeUndefined();
    expect((await loginWith("000000", ch)).body.code).toBe("TOTP_INVALID");
    expect((await loginWith(firstCode, ch)).body.code).toBe("TOTP_INVALID");

    t.clock.advanceMinutes(1);
    const ok = await loginWith(totpCode(uri, t.clock.now()), ch);
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toEqual(expect.any(String));
    expect(ok.body.user.totpEnabled).toBe(true);

    const noTotp = await loginWith(undefined, await challenge("khachsi@example.com"));
    expect(noTotp.status).toBe(200);
  });

  it("tắt TOTP cần mã hiện tại; sau đó đăng nhập lại chỉ bằng mã email", async () => {
    const { token, uri } = await enable();
    await api("delete", "/me/totp", token, { code: "000000" }).expect(422);
    t.clock.advanceMinutes(1);
    await api("delete", "/me/totp", token, { code: totpCode(uri, t.clock.now()) }).expect(204);
    expect((await api("get", "/me", token).expect(200)).body.totpEnabled).toBe(false);
    expect((await loginWith()).status).toBe(200);
    expect((await api("delete", "/me/totp", token, { code: "123456" })).status).toBe(409);
  });

  it("khóa chờ xác nhận hết hạn sau 10 phút và nhập sai quá 5 lần thì hủy", async () => {
    const token = await login(t, EMAIL);
    const c = await challenge();
    const uri = (await api("post", "/me/totp/setup", token, { challengeId: c.challengeId, code: c.devCode }).expect(200)).body.provisioningUri as string;
    for (let i = 0; i < 5; i++) await api("post", "/me/totp/confirm", token, { code: "000000" }).expect(422);
    expect((await api("post", "/me/totp/confirm", token, { code: totpCode(uri, t.clock.now()) })).body.code).toBe("TOTP_SETUP_REQUIRED");
    const c2 = await challenge();
    const uri2 = (await api("post", "/me/totp/setup", token, { challengeId: c2.challengeId, code: c2.devCode }).expect(200)).body.provisioningUri as string;
    t.clock.advanceMinutes(11);
    expect((await api("post", "/me/totp/confirm", token, { code: totpCode(uri2, t.clock.now()) })).body.code).toBe("TOTP_SETUP_REQUIRED");
  });

  it("nhân sự nội bộ không tắt được TOTP", async () => {
    const owner = await login(t, "chu@farmery.vn");
    expect((await api("delete", "/me/totp", owner, { code: "123456" }).expect(403)).body.code).toBe("FORBIDDEN_ROLE");
  });

  it("TC-71 (phần TOTP): đơn từ 2.000.000 đ đã bật TOTP dùng mã TOTP thay mã email, gắn đúng đơn, dùng một lần", async () => {
    const { token, uri } = await enable();
    const addressId = await addAddress(t, token);
    const orderOf = async (quantity: number) => {
      await setCart(t, token, "201", quantity).expect(200);
      const slot = await firstSlot(t, token, addressId);
      return (await place(t, token, { addressId, ...slot, paymentOption: "prepaid" }).expect(201)).body.id as string;
    };
    const id = await orderOf(17);
    const otherId = await orderOf(16);

    t.clock.advanceMinutes(1);
    const otp = (await api("post", `/orders/${id}/pay/otp`, token).expect(200)).body;
    expect(otp.method).toBe("totp");
    expect(otp.devCode).toBeUndefined();
    const code = totpCode(uri, t.clock.now());
    const proof = { challengeId: otp.challengeId, code };

    await api("post", `/orders/${otherId}/pay/confirm`, token, proof).expect(401);
    await api("post", `/orders/${id}/pay/confirm`, token, { ...proof, code: "000000" }).expect(401);
    const paid = await Promise.all([api("post", `/orders/${id}/pay/confirm`, token, proof), api("post", `/orders/${id}/pay/confirm`, token, proof)]);
    expect(paid.map((r) => r.status).sort()).toEqual([200, 409]);

    const reuse = (await api("post", `/orders/${otherId}/pay/otp`, token).expect(200)).body;
    expect((await api("post", `/orders/${otherId}/pay/confirm`, token, { challengeId: reuse.challengeId, code })).status).toBe(401);
  });

  it("đã bật TOTP thì mã email xin trước đó không còn dùng được cho bước xác thực nâng", async () => {
    const token = await login(t, EMAIL);
    const addressId = await addAddress(t, token);
    await setCart(t, token, "201", 17).expect(200);
    const slot = await firstSlot(t, token, addressId);
    const id = (await place(t, token, { addressId, ...slot, paymentOption: "prepaid" }).expect(201)).body.id as string;

    const email = (await api("post", `/orders/${id}/pay/otp`, token).expect(200)).body;
    expect(email.method).toBe("email");
    const c = await challenge();
    const uri = (await api("post", "/me/totp/setup", token, { challengeId: c.challengeId, code: c.devCode }).expect(200)).body.provisioningUri as string;
    await api("post", "/me/totp/confirm", token, { code: totpCode(uri, t.clock.now()) }).expect(204);

    const res = await api("post", `/orders/${id}/pay/confirm`, token, { challengeId: email.challengeId, code: email.devCode });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("OTP_INVALID");
  });
});
