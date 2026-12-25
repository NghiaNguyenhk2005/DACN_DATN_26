import { expect, test } from "@playwright/test";
import { ADMIN_URL, API_URL } from "../../playwright.config";
import resetDemo from "../global-setup";
import { loginAdmin } from "../helpers";

test.beforeEach(() => resetDemo());

test("tồn kho: thấy ít nhất 15 lô trong một màn hình và lọc nhanh được lô sắp hết hạn", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await loginAdmin(page, "kho@farmery.vn");
  await page.goto(`${ADMIN_URL}/kho`);

  const rows = page.locator("tbody tr.ant-table-row");
  await expect(rows.nth(14)).toBeVisible();
  const fifteenth = (await rows.nth(14).boundingBox())!;
  expect(fifteenth.y + fifteenth.height).toBeLessThanOrEqual(900);

  const filter = page.getByText(/^Sắp hết hạn \(\d+\)$/);
  const count = Number((await filter.innerText()).match(/\d+/)![0]);
  expect(count).toBeGreaterThan(0);
  await filter.click();
  await expect(page).toHaveURL(`${ADMIN_URL}/kho?loc=sap-het-han`);
  await expect(rows).toHaveCount(Math.min(count, 20));
  await expect(rows.filter({ hasText: /Còn [1-3] ngày|Hết hạn hôm nay|Đã hết hạn/ })).toHaveCount(Math.min(count, 20));
});

test("kho nghiệm thu đơn thu mua đã xác nhận: dòng tồn của lô tăng đúng số đạt, đơn rời danh sách chờ", async ({ page, request }) => {
  const otp = await (await request.post(`${API_URL}/auth/otp`, { data: { email: "vanhanh@farmery.vn" } })).json();
  const { accessToken } = await (await request.post(`${API_URL}/auth/login`, { data: { challengeId: otp.challengeId, code: otp.devCode } })).json();
  const onHand = async () => {
    const res = await request.get(`${API_URL}/admin/inventory/holdings?batchId=1002`, { headers: { Authorization: `Bearer ${accessToken}` } });
    return ((await res.json()) as { qtyOnHand: number }[]).reduce((sum, h) => sum + h.qtyOnHand, 0);
  };
  const before = await onHand();

  await loginAdmin(page, "kho@farmery.vn");
  await page.goto(`${ADMIN_URL}/kho`);
  await expect(page.getByText("PO-2026-7002")).toBeVisible();
  await page.getByRole("button", { name: "Nghiệm thu", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("PO-2026-7002");
  await dialog.getByLabel("Số lượng đạt").fill("70");
  await dialog.getByLabel("Số lượng từ chối").fill("6");
  await dialog.getByLabel("Số lượng hao hụt").fill("4");
  await dialog.getByRole("button", { name: "Xác nhận nhập kho" }).click();

  await expect(page.getByText(/Đã nghiệm thu đơn PO-2026-7002/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Nghiệm thu", exact: true })).toHaveCount(0);
  expect(await onHand()).toBe(before + 70);
});

test("cấu hình: vai chỉ xem thấy bảng mô tả, không có ô nhập bị khóa", async ({ page }) => {
  await loginAdmin(page, "vanhanh@farmery.vn");
  await page.goto(`${ADMIN_URL}/cau-hinh`);

  await expect(page.getByText("Chỉ chủ nền tảng được sửa cấu hình")).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "Phí giao hàng" })).toContainText("₫");
  await expect(page.locator("input[disabled]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lưu cấu hình" })).toHaveCount(0);
});

test("cấu hình: chủ nền tảng sửa phí giao và được hỏi lại trước khi lưu", async ({ page }) => {
  await loginAdmin(page, "chu@farmery.vn");
  await page.goto(`${ADMIN_URL}/cau-hinh`);

  const fee = page.getByLabel("Phí giao hàng (đã gồm thuế)");
  await expect(fee).not.toHaveValue("");
  await fee.fill("31000");
  await page.getByRole("button", { name: "Lưu cấu hình" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("31.000 ₫");
  await dialog.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Đã lưu cấu hình.")).toBeVisible();
});
