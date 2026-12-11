import { expect, test, type APIRequestContext, type Locator } from "@playwright/test";
import { ADMIN_URL, API_URL } from "../../playwright.config";
import resetDemo from "../global-setup";
import { loginAdmin } from "../helpers";

test.beforeEach(() => resetDemo());

async function apiToken(request: APIRequestContext, email: string) {
  const otp = await (await request.post(`${API_URL}/auth/otp`, { data: { email } })).json();
  const login = await request.post(`${API_URL}/auth/login`, { data: { challengeId: otp.challengeId, code: otp.devCode } });
  return { Authorization: `Bearer ${(await login.json()).accessToken}` };
}

async function createPaidOrder(request: APIRequestContext) {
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
  const addressId = (await address.json()).id;
  const { listing } = await (await request.get(`${API_URL}/products/1`)).json();
  expect((await request.put(`${API_URL}/cart/items/${listing.id}`, { headers, data: { quantity: 1 } })).ok()).toBe(true);
  const quote = await (await request.post(`${API_URL}/checkout/quote`, { headers, data: { addressId } })).json();
  const slot = quote.deliverySlots.find((s: { available: boolean }) => s.available);
  const placed = await request.post(`${API_URL}/orders`, {
    headers: { ...headers, "Idempotency-Key": crypto.randomUUID() },
    data: { addressId, deliveryDate: slot.date, deliverySlot: slot.slot, paymentOption: "prepaid" },
  });
  expect(placed.ok()).toBe(true);
  expect((await request.post(`${API_URL}/orders/${(await placed.json()).id}/pay`, { headers })).ok()).toBe(true);
}

for (const email of ["vanhanh@farmery.vn", "kho@farmery.vn"]) {
  test(`tổng quan của ${email}: số đơn và tồn kho bấm được, dẫn tới đúng hàng việc`, async ({ page, request }) => {
    await createPaidOrder(request);
    await loginAdmin(page, email);

    const packing = page.getByRole("link").filter({ has: page.locator(".ant-statistic-title", { hasText: "Cần đóng gói" }) });
    await expect(packing.locator(".ant-statistic-content")).toHaveText("1");
    await expect(page.getByRole("link").filter({ has: page.locator(".ant-statistic-title", { hasText: "Sắp hết hạn" }) })).toHaveAttribute(
      "href",
      "/kho?loc=sap-het-han",
    );
    await packing.click();
    await expect(page).toHaveURL(`${ADMIN_URL}/van-hanh?hang=can-dong-goi`);
    await expect(page.getByRole("tab", { name: "Cần đóng gói (1)" })).toHaveAttribute("aria-selected", "true");
  });
}

test("tổng quan của kiểm duyệt: số việc chờ và quá hạn bấm được", async ({ page, request }) => {
  const seller = await apiToken(request, "nongdan@example.com");
  const day = (offset: number) =>
    new Date(Date.now() + offset * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  const batch = await request.post(`${API_URL}/seller/batches`, {
    headers: seller,
    data: { productId: "1", harvestDate: day(0), bestBefore: day(7), declaredQuantity: 10 },
  });
  expect(batch.status()).toBe(201);

  await loginAdmin(page, "kiemduyet@farmery.vn");
  const stat = (title: string) => page.getByRole("link").filter({ has: page.locator(".ant-statistic-title", { hasText: title }) });
  await expect(stat("Quá hạn")).toBeVisible();
  await stat("Chờ duyệt").click();
  await expect(page).toHaveURL(new RegExp(`^${ADMIN_URL}/kiem-duyet`));
});

const overlaps = async (a: Locator, b: Locator) => {
  const [p, q] = [(await a.boundingBox())!, (await b.boundingBox())!];
  return p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
};

test("điện thoại: nút mở menu không đè lên tiêu đề trang", async ({ page }) => {
  await loginAdmin(page, "kho@farmery.vn");
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.locator("button:has(.anticon-bars)").first();

  for (const [path, title] of [["/", "Tổng quan"], ["/van-hanh", "Vận hành đơn"], ["/kho", "Tồn kho theo lô"]] as const) {
    await page.goto(`${ADMIN_URL}${path}`);
    const heading = page.getByRole("heading", { name: title });
    await expect(heading).toBeVisible();
    await expect(menu).toBeVisible();
    expect(await overlaps(menu, heading), title).toBe(false);
  }
});
