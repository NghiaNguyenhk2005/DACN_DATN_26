import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { API_URL, SHOP_URL } from "../../playwright.config";
import { loginShop } from "../helpers";

test.beforeEach(async ({ request }) => {
  expect((await request.post(`${API_URL}/dev/reset`)).status()).toBe(204);
});

async function placePaidOrder(page: Page): Promise<string> {
  await page.goto(`${SHOP_URL}/san-pham/dau-tay-1`);
  await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
  await expect(page.locator("p[role='status']:visible", { hasText: "Đã thêm vào giỏ" })).toBeVisible();
  await page.goto(`${SHOP_URL}/thanh-toan`);
  await page.getByRole("button", { name: "Đặt hàng", exact: true }).click();
  await expect(page).toHaveURL(/\/don-hang\/[0-9]+$/);
  await page.getByRole("button", { name: /^Thanh toán [\d.]+₫$/ }).click();
  await expect(page.getByRole("heading", { name: "Đặt hàng thành công" })).toBeVisible();
  return page.url().split("/").pop()!;
}

async function completeOrder(request: APIRequestContext, id: string) {
  const { challengeId, devCode } = await (await request.post(`${API_URL}/auth/otp`, { data: { email: "staff@example.com" } })).json();
  const { accessToken } = await (await request.post(`${API_URL}/auth/login`, { data: { challengeId, code: devCode } })).json();
  for (const expectedStatus of ["paid", "packing", "on_trip", "handed_to_3pl", "delivering", "delivered"]) {
    await expect(await request.post(`${API_URL}/admin/orders/${id}/advance`, {
      headers: { Authorization: `Bearer ${accessToken}` }, data: { expectedStatus },
    })).toBeOK();
  }
}

test("khách đánh giá sản phẩm sau khi đơn hoàn tất, trang sản phẩm hiện điểm và nhận xét, rồi mua lại", async ({ page, request }) => {
  await loginShop(page, "khachle@example.com");
  const id = await placePaidOrder(page);
  await expect(page.getByRole("heading", { name: "Đánh giá sản phẩm" })).toHaveCount(0);
  await completeOrder(request, id);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Đánh giá sản phẩm" })).toBeVisible();
  await page.getByRole("button", { name: "Gửi đánh giá" }).click();
  await expect(page.getByText("Vui lòng chọn số sao.")).toBeVisible();
  await page.getByRole("radio", { name: "4 sao" }).check({ force: true });
  await page.getByLabel(/^Nhận xét về /).fill("Dâu ngọt, giao đúng giờ");
  await page.getByRole("button", { name: "Gửi đánh giá" }).click();
  await expect(page.getByText("Dâu ngọt, giao đúng giờ")).toBeVisible();
  await expect(page.getByRole("button", { name: "Gửi đánh giá" })).toHaveCount(0);

  await page.getByRole("button", { name: "Mua lại" }).click();
  await expect(page).toHaveURL(`${SHOP_URL}/gio-hang`);
  await expect(page.getByRole("link", { name: /Dâu tây/ }).first()).toBeVisible();

  await page.goto(`${SHOP_URL}/san-pham/dau-tay-1`);
  const reviews = page.getByRole("region", { name: "Đánh giá của người mua" });
  await expect(reviews.getByText("Dâu ngọt, giao đúng giờ")).toBeVisible();
  await expect(reviews.getByText("K*** Anh")).toBeVisible();
  await expect(page.getByRole("link", { name: /4 · 1 đánh giá/ })).toBeVisible();
});
