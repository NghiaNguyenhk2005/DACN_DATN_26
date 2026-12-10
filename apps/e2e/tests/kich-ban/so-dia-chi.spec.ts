import { expect, test } from "@playwright/test";
import { SHOP_URL } from "../../playwright.config";
import { loginShop } from "../helpers";

test("khách đổi địa chỉ mặc định rồi xóa từ màn thanh toán", async ({ page }) => {
  await loginShop(page, "khachle@example.com");
  await page.goto(`${SHOP_URL}/san-pham/dau-tay-1`);
  await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
  await expect(page.locator("p[role='status']:visible", { hasText: "Đã thêm vào giỏ" })).toBeVisible();
  await page.goto(`${SHOP_URL}/thanh-toan`);
  await page.getByRole("button", { name: "Thêm địa chỉ" }).click();
  await page.getByLabel("Họ tên người nhận").fill("Người mua thử");
  await page.getByLabel("Số điện thoại").fill("0987654321");
  await page.getByLabel("Số nhà, tên đường").fill("15 Nguyễn Huệ");
  await page.getByLabel("Phường / xã").fill("Phường Bến Nghé");
  await page.getByRole("button", { name: "Lưu địa chỉ" }).click();
  await expect(page.getByText("15 Nguyễn Huệ", { exact: false })).toBeVisible();
  const address = page.getByRole("group", { name: "Địa chỉ Người mua thử" });
  await address.getByRole("button", { name: "Sửa" }).click();
  await page.getByLabel("Số nhà, tên đường").fill("20 Nguyễn Huệ");
  await page.getByText("Đặt làm địa chỉ mặc định").click();
  await page.getByRole("button", { name: "Lưu địa chỉ" }).click();
  await expect(address.getByText("20 Nguyễn Huệ", { exact: false })).toBeVisible();
  await expect(address.getByText("Mặc định")).toBeVisible();
  await address.getByRole("button", { name: "Xóa" }).click();
  await address.getByRole("button", { name: "Xác nhận xóa" }).click();
  await expect(address).toHaveCount(0);
});
