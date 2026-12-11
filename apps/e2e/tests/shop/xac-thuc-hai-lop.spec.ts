import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import resetDemo from "../global-setup";
import { loginShop } from "../helpers";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Mã TOTP RFC 6238 từ khóa base32; `skip` lấy mã của bước kề để ba lần dùng liên tiếp không trùng bước. */
function totp(secret: string, skip = 0): string {
  let bits = 0;
  let acc = 0;
  const bytes: number[] = [];
  for (const ch of secret) {
    acc = (acc << 5) | BASE32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 255);
    }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + skip));
  const digest = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = digest[digest.length - 1]! & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

test.beforeEach(() => resetDemo());
test.afterAll(() => resetDemo());

test.describe("Shop — xác thực hai lớp tùy chọn (FR1.7)", () => {
  test("bật bằng mã QR, đăng nhập lại cần mã, rồi tắt", async ({ page, context }) => {
    await loginShop(page, "khachle@example.com");
    await page.goto("/tai-khoan/bao-mat");

    await page.getByRole("button", { name: "Bật xác thực hai lớp" }).click();
    const emailCode = (await page.getByText(/Mã của bạn: \d{6}/).innerText()).match(/\d{6}/)![0];
    await page.getByLabel("Mã đã gửi tới email của bạn").fill(emailCode);
    await page.getByRole("button", { name: "Tiếp tục" }).click();
    await expect(page.getByLabel("Mã QR thiết lập xác thực hai lớp")).toBeVisible();
    const secret = (await page.locator("code").innerText()).trim();
    await page.getByLabel("Mã từ ứng dụng xác thực").fill(totp(secret, -1));
    await page.getByRole("button", { name: "Xác nhận và bật" }).click();
    await expect(page.getByText(/Đã bật\. Khi đăng nhập/)).toBeVisible();

    await context.clearCookies();
    await page.waitForTimeout(5500); // chờ hết thời gian chờ gửi lại mã (OTP_RESEND_COOLDOWN_SECONDS=5)
    await page.goto("/dang-nhap");
    await page.getByLabel("Email").fill("khachle@example.com");
    await page.getByRole("button", { name: "Nhận mã đăng nhập" }).click();
    await page.getByLabel("Mã OTP").fill(await page.locator("strong.tracking-widest").innerText());
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByLabel("Mã từ ứng dụng xác thực")).toBeVisible();
    await expect(page).toHaveURL(/dang-nhap/);

    await page.getByLabel("Mã từ ứng dụng xác thực").fill("000000");
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByText("Mã xác thực không đúng hoặc đã dùng")).toBeVisible();

    await page.getByLabel("Mã từ ứng dụng xác thực").fill(totp(secret));
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByRole("button", { name: /^Tài khoản: / })).toBeVisible();

    await page.goto("/tai-khoan/bao-mat");
    await page.getByLabel("Mã hiện tại để tắt xác thực hai lớp").fill(totp(secret, 1));
    await page.getByRole("button", { name: "Tắt xác thực hai lớp" }).click();
    await expect(page.getByRole("button", { name: "Bật xác thực hai lớp" })).toBeVisible();
  });
});
