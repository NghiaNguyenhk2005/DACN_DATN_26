import { expect, test, type APIRequestContext } from "@playwright/test";
import { ADMIN_URL, API_URL } from "../../playwright.config";
import resetDemo from "../global-setup";
import { loginAdmin } from "../helpers";

test.beforeEach(() => resetDemo());

async function apiToken(request: APIRequestContext, email: string) {
  const otp = await (await request.post(`${API_URL}/auth/otp`, { data: { email } })).json();
  const login = await request.post(`${API_URL}/auth/login`, { data: { challengeId: otp.challengeId, code: otp.devCode } });
  return { Authorization: `Bearer ${(await login.json()).accessToken}` };
}

/** Đặt và trả tiền `count` đơn, mỗi đơn một sản phẩm. */
async function createPaidOrders(request: APIRequestContext, count: number) {
  const headers = await apiToken(request, "khachtuchoi@example.com");
  const address = await request.post(`${API_URL}/me/addresses`, {
    headers,
    data: {
      recipientName: "Khách kiểm thử",
      phone: "0987654321",
      addressLine: "12 Phan Đình Phùng",
      ward: "Phường 1",
      province: "TP. Hồ Chí Minh",
    },
  });
  expect(address.ok()).toBe(true);
  const addressId = (await address.json()).id;
  const { listing } = await (await request.get(`${API_URL}/products/1`)).json();

  type Order = { id: string; orderCode: string };
  const orders: Order[] = [];
  for (let i = 0; i < count; i++) {
    expect((await request.put(`${API_URL}/cart/items/${listing.id}`, { headers, data: { quantity: 1 } })).ok()).toBe(true);
    const quote = await (await request.post(`${API_URL}/checkout/quote`, { headers, data: { addressId } })).json();
    const slot = quote.deliverySlots.find((s: { available: boolean }) => s.available);
    const placed = await request.post(`${API_URL}/orders`, {
      headers: { ...headers, "Idempotency-Key": crypto.randomUUID() },
      data: { addressId, deliveryDate: slot.date, deliverySlot: slot.slot, paymentOption: "prepaid" },
    });
    expect(placed.ok()).toBe(true);
    const order = await placed.json();
    expect((await request.post(`${API_URL}/orders/${order.id}/pay`, { headers })).ok()).toBe(true);
    orders.push(order);
  }
  return orders;
}

async function advance(request: APIRequestContext, orderId: string, expectedStatus: string) {
  const headers = await apiToken(request, "kho@farmery.vn");
  const res = await request.post(`${API_URL}/admin/orders/${orderId}/advance`, { headers, data: { expectedStatus } });
  expect(res.ok()).toBe(true);
}

test("kho vào thẳng hàng cần đóng gói và chuyển nhiều đơn một lượt; đơn đã bị chuyển trước thì báo lỗi đúng đơn đó", async ({
  page,
  request,
}) => {
  const orders = await createPaidOrders(request, 3);
  await loginAdmin(page, "kho@farmery.vn");
  await page.goto(`${ADMIN_URL}/van-hanh`);
  await expect(page.getByRole("tab", { name: "Cần đóng gói (3)" })).toHaveAttribute("aria-selected", "true");

  const dialog = page.getByRole("dialog");
  const selectAndOpen = async () => {
    for (const o of orders) await page.getByRole("checkbox", { name: `Chọn đơn ${o.orderCode}` }).check();
    await page.getByRole("button", { name: "Chuyển bước (3)" }).click();
  };

  await selectAndOpen();
  await dialog.getByRole("button", { name: "Xác nhận chuyển" }).click();
  await expect(dialog.getByText("Đã chuyển 3/3 đơn")).toBeVisible();
  await dialog.getByRole("button", { name: "Xong" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("tab", { name: "Đang đóng gói (3)" }).click();
  await expect(page).toHaveURL(/hang=dang-dong-goi/);
  await selectAndOpen();
  await advance(request, orders[1]!.id, "packing");
  await dialog.getByRole("button", { name: "Xác nhận chuyển" }).click();
  await expect(dialog.getByText("Đã chuyển 2/3 đơn")).toBeVisible();
  await expect(dialog.getByRole("listitem").filter({ hasText: orders[0]!.orderCode })).toContainText("Thành công");
  await expect(dialog.getByRole("listitem").filter({ hasText: orders[1]!.orderCode })).toContainText("Đơn vừa được chuyển bước");
  await expect(dialog.getByRole("listitem").filter({ hasText: orders[2]!.orderCode })).toContainText("Thành công");
});

test("kho không chuyển được đơn đã bàn giao; vận hành thì được và bấm cả dòng để mở đơn", async ({ page, request }) => {
  const order = (await createPaidOrders(request, 1))[0]!;
  for (const from of ["paid", "packing", "on_trip"]) await advance(request, order.id, from);

  await loginAdmin(page, "kho@farmery.vn");
  await page.goto(`${ADMIN_URL}/van-hanh?hang=dang-giao`);
  await expect(page.getByRole("link", { name: order.orderCode })).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Chuyển bước/ })).toHaveCount(0);

  await page.evaluate(() => localStorage.clear());
  await loginAdmin(page, "vanhanh@farmery.vn");
  await page.goto(`${ADMIN_URL}/van-hanh`);
  await expect(page.getByRole("tab", { name: "Tất cả (1)" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("checkbox", { name: `Chọn đơn ${order.orderCode}` })).toBeEnabled();
  await page.getByRole("row").filter({ hasText: order.orderCode }).getByRole("cell").nth(2).click();
  await expect(page).toHaveURL(`${ADMIN_URL}/van-hanh/${order.id}`);
});

test("điện thoại: đơn hiện dạng thẻ, mã đơn nằm trên một dòng", async ({ page, request }) => {
  const order = (await createPaidOrders(request, 1))[0]!;
  await loginAdmin(page, "kho@farmery.vn");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${ADMIN_URL}/van-hanh`);

  const code = page.getByRole("link", { name: order.orderCode });
  await expect(code).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  expect((await code.boundingBox())!.height).toBeLessThan(30);
  await expect(page.getByRole("checkbox", { name: `Chọn đơn ${order.orderCode}` })).toBeVisible();
});
