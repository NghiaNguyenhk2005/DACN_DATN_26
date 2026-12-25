import { expect, test, type APIRequestContext } from "@playwright/test";
import { ADMIN_URL, API_URL } from "../../playwright.config";
import { loginAdmin } from "../helpers";

test.beforeEach(async ({ request }) => {
  expect((await request.post(`${API_URL}/dev/reset`)).status()).toBe(204);
});

async function tokenOf(request: APIRequestContext, email: string) {
  const otp = await (await request.post(`${API_URL}/auth/otp`, { data: { email } })).json();
  const res = await request.post(`${API_URL}/auth/login`, { data: { challengeId: otp.challengeId, code: otp.devCode } });
  return { Authorization: `Bearer ${(await res.json()).accessToken}` };
}

/** Năm đơn COD, hủy hai: 40%, vượt ngưỡng 30%. */
async function placeAndCancel(request: APIRequestContext) {
  const headers = await tokenOf(request, "khachle@example.com");
  const address = await (
    await request.post(`${API_URL}/me/addresses`, {
      headers,
      data: { recipientName: "Trần Minh Anh", phone: "0987654321", addressLine: "12 Phan Đình Phùng", ward: "Phường 1", province: "TP. Hồ Chí Minh" },
    })
  ).json();
  const ids: string[] = [];
  for (let i = 0; i < 5; i++) {
    await request.put(`${API_URL}/cart/items/201`, { headers, data: { quantity: 1 } });
    const quote = await (await request.post(`${API_URL}/checkout/quote`, { headers, data: { addressId: address.id } })).json();
    const slot = quote.deliverySlots.findLast((s: { available: boolean }) => s.available);
    const res = await request.post(`${API_URL}/orders`, {
      headers: { ...headers, "Idempotency-Key": crypto.randomUUID() },
      data: { addressId: address.id, deliveryDate: slot.date, deliverySlot: slot.slot, paymentOption: "cod" },
    });
    expect(res.status()).toBe(201);
    ids.push((await res.json()).id);
  }
  for (const id of ids.slice(0, 2)) expect((await request.post(`${API_URL}/orders/${id}/cancel`, { headers })).status()).toBe(200);
}

test("vận hành thấy cảnh báo tỷ lệ hủy đơn trên bảng giám sát và xác nhận đã xem", async ({ page, request }) => {
  await placeAndCancel(request);
  await loginAdmin(page, "vanhanh@farmery.vn");
  await page.getByRole("link", { name: "Bảng giám sát" }).first().click();
  for (const name of ["Lô cận hạn", "Chuyến trong ngày", "Đơn trễ", "Khiếu nại sắp quá hạn", "Cảnh báo luật ngưỡng"]) {
    await expect(page.getByRole("button", { name: new RegExp(`^${name}:`) })).toBeVisible();
  }
  const alerts = page.getByRole("button", { name: /^Cảnh báo luật ngưỡng:/ });
  await expect(alerts).toHaveAccessibleName(/: 1 quá ngưỡng/);
  await alerts.click();
  const row = page.getByRole("row", { name: /Tỷ lệ hủy đơn bất thường/ });
  await expect(row).toContainText("40% số đơn đặt trong 24 giờ, ngưỡng 30%");
  await row.getByRole("button", { name: "Đã xem" }).click();
  await expect(page.getByText("Không có cảnh báo nào chưa xác nhận.")).toBeVisible();
  await expect(alerts).toHaveAccessibleName(/: 0 quá ngưỡng/);
});

test("quản trị viên nới ngưỡng cận hạn thì kho thấy thêm lô; kho chỉ thấy hai ô của mình", async ({ page, browser }) => {
  const warehouse = await browser.newPage();
  try {
    await loginAdmin(warehouse, "kho@farmery.vn");
    await warehouse.goto(`${ADMIN_URL}/giam-sat`);
    const lots = warehouse.getByRole("button", { name: /^Lô cận hạn:/ });
    await expect(lots).toBeVisible();
    await expect(warehouse.getByRole("button", { name: /quá ngưỡng, \d+ sắp tới ngưỡng$/ })).toHaveCount(2);
    const flagged = async () => {
      const [, critical, warning] = /: (\d+) quá ngưỡng, (\d+) sắp tới/.exec((await lots.getAttribute("aria-label"))!)!;
      return Number(critical) + Number(warning);
    };
    const before = await flagged();

    await loginAdmin(page, "chu@farmery.vn");
    await page.goto(`${ADMIN_URL}/cau-hinh`);
    await page.getByLabel("Báo lô cận hạn trước").fill("30");
    await page.getByRole("button", { name: "Lưu cấu hình" }).click();
    await expect(page.getByRole("dialog")).toContainText("Từ 2 ngày thành 30 ngày");
    await page.getByRole("dialog").getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByText("Đã lưu cấu hình.")).toBeVisible();

    await warehouse.getByRole("button", { name: "Làm mới" }).click();
    await expect.poll(flagged).toBeGreaterThan(before);
  } finally {
    await warehouse.close();
  }
});
