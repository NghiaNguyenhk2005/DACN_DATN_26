import { expect, test } from "@playwright/test";
import { ADMIN_URL } from "../../playwright.config";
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
