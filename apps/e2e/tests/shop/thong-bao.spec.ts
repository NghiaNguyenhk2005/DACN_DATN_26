import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { API_URL } from "../../playwright.config";
import resetDemo from "../global-setup";

test.beforeEach(() => resetDemo());

async function login(page: Page, email: string) {
  await page.goto("/dang-nhap");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Nhận mã đăng nhập" }).click();
  const code = await page.locator("strong.tracking-widest").innerText();
  await page.getByLabel("Mã OTP").fill(code);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL("/");
}

/** Đặt một đơn trả trước qua API bằng phiên đang đăng nhập; trả về mã định danh đơn. */
async function placeOrder(api: APIRequestContext, token: string): Promise<string> {
  const headers = { Authorization: `Bearer ${token}` };
  const address = await api.post(`${API_URL}/me/addresses`, {
    headers,
    data: { recipientName: "Trần Minh Anh", phone: "0987654321", addressLine: "12 Nguyễn Huệ", ward: "Phường Bến Nghé", province: "TP. Hồ Chí Minh" },
  });
  const addressId = (await address.json()).id;
  await api.put(`${API_URL}/cart/items/217`, { headers, data: { quantity: 1 } });
  const quote = await (await api.post(`${API_URL}/checkout/quote`, { headers, data: { addressId } })).json();
  const slot = quote.deliverySlots.find((s: { available: boolean }) => s.available);
  const order = await api.post(`${API_URL}/orders`, {
    headers: { ...headers, "Idempotency-Key": randomUUID() },
    data: { addressId, paymentOption: "prepaid", deliveryDate: slot.date, deliverySlot: slot.slot },
  });
  expect(order.status()).toBe(201);
  return (await order.json()).id;
}

test("đặt đơn xong thấy thông báo trên chuông, bấm vào mở đúng đơn và số chưa đọc giảm", async ({ page, request }) => {
  await login(page, "khachle@example.com");
  await expect(page.getByRole("button", { name: "Thông báo, 0 chưa đọc" })).toBeVisible();

  const token = (await page.context().cookies()).find((c) => c.name === "farmery_token")!.value;
  const orderId = await placeOrder(request, token);
  await page.reload();

  await page.getByRole("button", { name: "Thông báo, 1 chưa đọc" }).click();
  await page.getByRole("menuitem", { name: /Đã nhận đơn/ }).click();

  await expect(page).toHaveURL(`/don-hang/${orderId}`);
  await expect(page.getByRole("button", { name: "Thông báo, 0 chưa đọc" })).toBeVisible();
});
