import { expect, test } from "@playwright/test";
import { ADMIN_URL, API_URL, SHOP_URL } from "../../playwright.config";
import { loginAdmin, loginShop } from "../helpers";

test.beforeEach(async ({ request }) => {
  expect((await request.post(`${API_URL}/dev/reset`)).status()).toBe(204);
});

test("quản trị viên khóa tài khoản: phiên của khách mất hiệu lực, đăng nhập lại thấy lý do, mở khóa thì vào được", async ({ browser }) => {
  test.setTimeout(60_000);
  const buyer = await browser.newPage();
  const owner = await browser.newPage();
  try {
    await loginShop(buyer, "khachle@example.com");
    await loginAdmin(owner, "chu@farmery.vn");
    await owner.goto(`${ADMIN_URL}/tai-khoan`);
    await expect(owner.getByRole("row", { name: /chu@farmery\.vn/ })).toContainText("Chính bạn");

    await owner.getByLabel("Tìm tài khoản").fill("khachle");
    await owner.getByLabel("Tìm tài khoản").press("Enter");
    const row = owner.getByRole("row", { name: /khachle@example.com/ });
    await expect(owner.locator("tbody tr.ant-table-row")).toHaveCount(1);
    await row.getByRole("button", { name: "Khóa", exact: true }).click();
    const dialog = owner.getByRole("dialog");
    await dialog.getByLabel("Lý do").fill("Đặt đơn ảo nhiều lần");
    await dialog.getByRole("button", { name: "Khóa tài khoản" }).click();
    await expect(row).toContainText("Đang khóa");
    await expect(row).toContainText("Đặt đơn ảo nhiều lần");

    await buyer.goto(`${SHOP_URL}/don-hang`);
    await expect(buyer).toHaveURL(/\/dang-nhap/);
    await buyer.getByLabel("Email").fill("khachle@example.com");
    // API giãn cách 5 giây giữa hai lần gửi mã cho cùng một email.
    await buyer.waitForTimeout(5_000);
    await buyer.getByRole("button", { name: "Nhận mã đăng nhập" }).click();
    await buyer.getByLabel("Mã OTP").fill(await buyer.locator("strong.tracking-widest").innerText());
    await buyer.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(buyer.getByText(/Tài khoản đang bị tạm khóa\. Lý do: Đặt đơn ảo nhiều lần/)).toBeVisible();

    await row.getByRole("button", { name: "Mở khóa" }).click();
    await owner.getByRole("dialog").getByLabel("Lý do").fill("Đã xác minh lại với khách");
    await owner.getByRole("dialog").getByRole("button", { name: "Mở khóa tài khoản" }).click();
    await expect(row).toContainText("Hoạt động");
    await buyer.waitForTimeout(5_000);
    await loginShop(buyer, "khachle@example.com");
  } finally {
    await buyer.close();
    await owner.close();
  }
});

test("vận hành không thấy mục Tài khoản", async ({ page }) => {
  await loginAdmin(page, "vanhanh@farmery.vn");
  await expect(page.getByRole("link", { name: "Vận hành đơn" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Tài khoản", exact: true })).toHaveCount(0);
  await page.goto(`${ADMIN_URL}/tai-khoan`);
  await expect(page.getByText("Tài khoản của bạn không có quyền vào mục này.")).toBeVisible();
});
