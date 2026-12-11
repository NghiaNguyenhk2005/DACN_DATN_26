import { expect, test } from "@playwright/test";
import { ADMIN_URL, API_URL, SHOP_URL } from "../../playwright.config";
import { loginAdmin, loginShop } from "../helpers";

test.beforeEach(async ({ request }) => {
  const reset = await request.post(`${API_URL}/dev/reset`);
  expect(reset.status()).toBe(204);
});

test("đơn trả trước trên 2 triệu yêu cầu mã xác thực trong trình duyệt", async ({ page }) => {
  await loginShop(page, "khachle@example.com");
  await page.goto(`${SHOP_URL}/san-pham/dau-tay-1`);
  const buy = page.getByRole("complementary", { name: "Mua hàng" });
  const quantity = buy.getByRole("textbox", { name: "số lượng" });
  await quantity.fill("17");
  await quantity.press("Enter");
  await buy.getByRole("button", { name: "Thêm vào giỏ" }).click();
  await expect(page.locator("p[role='status']:visible", { hasText: "Đã thêm vào giỏ" })).toBeVisible();
  await page.goto(`${SHOP_URL}/thanh-toan`);
  await page.getByRole("button", { name: "Đặt hàng", exact: true }).click();
  await expect(page).toHaveURL(/\/don-hang\/[0-9]+$/);
  const pay = page.getByRole("button", { name: /^Thanh toán [\d.]+₫$/ });
  await expect(pay).toBeDisabled();
  await page.getByRole("button", { name: "Gửi OTP thanh toán", exact: true }).click();
  const hint = page.getByText(/Mã OTP demo [0-9]{6}/);
  await page.getByLabel("Mã OTP thanh toán").fill((await hint.innerText()).slice(-6));
  await pay.click();
  await expect(page.getByRole("heading", { name: "Đặt hàng thành công" })).toBeVisible();
});

test("khách gửi yêu cầu đổi trả và vận hành cập nhật kết quả", async ({ browser, request }) => {
  const buyer = await browser.newPage();
  const staff = await browser.newPage();
  try {
    await loginShop(buyer, "khachle@example.com");
    await buyer.goto(`${SHOP_URL}/san-pham/dau-tay-1`);
    await buyer.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await expect(buyer.locator("p[role='status']:visible", { hasText: "Đã thêm vào giỏ" })).toBeVisible();
    await buyer.goto(`${SHOP_URL}/thanh-toan`);
    await buyer.getByRole("button", { name: "Đặt hàng", exact: true }).click();
    await expect(buyer).toHaveURL(/\/don-hang\/[0-9]+$/);
    const id = buyer.url().split("/").pop();
    await buyer.getByRole("button", { name: /^Thanh toán [\d.]+₫$/ }).click();
    await expect(buyer.getByRole("heading", { name: "Đặt hàng thành công" })).toBeVisible();

    const otp = await request.post(`${API_URL}/auth/otp`, { data: { email: "vanhanh@farmery.vn" } });
    const { challengeId, devCode } = await otp.json();
    const signed = await request.post(`${API_URL}/auth/login`, { data: { challengeId, code: devCode } });
    const { accessToken } = await signed.json();
    for (const expectedStatus of ["paid", "packing", "on_trip", "handed_to_3pl", "delivering"]) {
      const result = await request.post(`${API_URL}/admin/orders/${id}/advance`, {
        headers: { Authorization: `Bearer ${accessToken}` }, data: { expectedStatus },
      });
      await expect(result).toBeOK();
    }

    await buyer.reload();
    await buyer.getByLabel("Lý do đổi trả").fill("Thùng bị dập");
    await buyer.getByLabel("Đường dẫn ảnh").fill("https://example.test/package.jpg");
    await buyer.getByRole("button", { name: "Gửi yêu cầu đổi trả" }).click();
    await expect(buyer.getByText("Đang xem xét yêu cầu đổi trả")).toBeVisible();
    await loginAdmin(staff, "staff@example.com");
    await staff.goto(`${ADMIN_URL}/van-hanh/${id}`);
    await staff.getByRole("button", { name: "Hoàn tiền", exact: true }).click();
    await expect(staff.getByRole("paragraph").filter({ hasText: /^Đã xử lý yêu cầu đổi trả$/ })).toBeVisible();
    await buyer.reload();
    await expect(buyer.getByText("Yêu cầu đổi trả đã được xử lý")).toBeVisible();
  } finally {
    await buyer.close();
    await staff.close();
  }
});
