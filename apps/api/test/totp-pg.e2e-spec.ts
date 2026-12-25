import request from "supertest";
import { PRISMA_CLIENT, type PrismaClient } from "../src/core/prisma";
import { createTestApp, login, type TestApp } from "./support";
import { totpCode } from "./totp-helper";

const describePg = process.env.STORAGE === "prisma" ? describe : describe.skip;
const EMAIL = "khachle@example.com";

describePg("TOTP của khách lẻ trên PostgreSQL (FR1.7)", () => {
  let t: TestApp;
  const db = () => t.app.get<PrismaClient>(PRISMA_CLIENT);
  const api = (method: "get" | "post" | "delete", path: string, token?: string, body?: object) => {
    const req = request(t.http())[method](`/api${path}`);
    if (token) req.auth(token, { type: "bearer" });
    return body ? req.send(body) : req;
  };
  const challenge = async () => (await api("post", "/auth/otp", undefined, { email: EMAIL }).expect(200)).body as { challengeId: string; devCode: string };

  beforeAll(async () => {
    t = await createTestApp();
  }, 60_000);
  afterAll(async () => {
    await t?.app.close();
  });
  beforeEach(async () => {
    await request(t.http()).post("/api/dev/reset").expect(204);
  }, 60_000);

  it("khóa lưu mã hóa, đăng nhập cần mã sau khi khởi động lại, tắt thì xóa khóa", async () => {
    const token = await login(t, EMAIL);
    const c = await challenge();
    const uri = (await api("post", "/me/totp/setup", token, { challengeId: c.challengeId, code: c.devCode }).expect(200)).body.provisioningUri as string;
    await api("post", "/me/totp/confirm", token, { code: totpCode(uri, t.clock.now()) }).expect(204);
    const row = await db().user.findFirstOrThrow({ where: { email: EMAIL } });
    expect(row.totpSecretEnc).toEqual(expect.any(String));
    expect(uri).not.toContain(row.totpSecretEnc!);

    await t.app.close();
    t = await createTestApp();
    const again = await challenge();
    const missing = await api("post", "/auth/login", undefined, { challengeId: again.challengeId, code: again.devCode });
    expect(missing.body.code).toBe("TOTP_REQUIRED");
    t.clock.advanceMinutes(1);
    const ok = await api("post", "/auth/login", undefined, { challengeId: again.challengeId, code: again.devCode, totpCode: totpCode(uri, t.clock.now()) });
    expect(ok.status).toBe(200);

    t.clock.advanceMinutes(1);
    await api("delete", "/me/totp", ok.body.accessToken, { code: totpCode(uri, t.clock.now()) }).expect(204);
    const after = await db().user.findFirstOrThrow({ where: { email: EMAIL } });
    expect(after.totpSecretEnc).toBeNull();
    expect(after.totpLastStep).toBeNull();
  }, 120_000);
});
