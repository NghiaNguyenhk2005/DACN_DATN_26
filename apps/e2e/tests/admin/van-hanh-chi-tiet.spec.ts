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

/** Đặt và trả tiền `count` đơn, mỗi đơn một sản phẩm; đơn đầu mảng đặt trước. */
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

test("chi tiết đơn: hàng trong đơn thấy ngay, chỉ một phần tiến trình", async ({ page, request }) => {
  const order = (await createPaidOrders(request, 1))[0]!;
  await page.setViewportSize({ width: 1440, height: 900 });
  await loginAdmin(page, "vanhanh@farmery.vn");
  await page.goto(`${ADMIN_URL}/van-hanh/${order.id}`);

  const items = page.locator(".ant-card", { hasText: "Hàng trong đơn" }).last().getByRole("table");
  await expect(items).toBeVisible();
  expect((await items.boundingBox())!.y).toBeLessThan(600);
  await expect(page.locator(".ant-steps")).toHaveCount(0);
  await expect(page.locator(".ant-timeline")).toHaveCount(1);
  await expect(page.locator(".ant-timeline")).toContainText("Hoàn tất");
});

test("chuyển và mở đơn kế tiếp: sang đơn cũ nhất cùng bước, hết đơn thì về hàng việc", async ({ page, request }) => {
  const [first, second] = await createPaidOrders(request, 2);
  await loginAdmin(page, "kho@farmery.vn");
  await page.goto(`${ADMIN_URL}/van-hanh/${first!.id}`);

  const advanceAndOpenNext = async () => {
    await page.getByRole("button", { name: "Chuyển và mở đơn kế tiếp" }).click();
    await page.getByRole("tooltip").getByRole("button", { name: "Chuyển bước" }).click();
  };

  await page.getByLabel("Ghi chú khi chuyển bước").fill("Đã xếp vào thùng lạnh");
  await advanceAndOpenNext();
  await expect(page).toHaveURL(`${ADMIN_URL}/van-hanh/${second!.id}`);
  await expect(page.getByText(`Đơn ${second!.orderCode}`)).toBeVisible();
  await expect(page.getByLabel("Ghi chú khi chuyển bước")).toHaveValue("");

  await advanceAndOpenNext();
  await expect(page).toHaveURL(`${ADMIN_URL}/van-hanh?hang=can-dong-goi`);
  await expect(page.getByRole("tab", { name: "Đang đóng gói (2)" })).toBeVisible();

  await page.goto(`${ADMIN_URL}/van-hanh/${first!.id}`);
  await expect(page.locator(".ant-timeline")).toContainText("Đã xếp vào thùng lạnh");
});
