import { expect, test } from "@playwright/test";

test.describe("Shop — sắp xếp kết quả và trang điều khoản", () => {
  test("đổi cách sắp xếp đưa lên URL, hiện tổng số kết quả và giữ khi lọc", async ({ page }) => {
    await page.goto("/tim-kiem");
    await expect(page.getByRole("status").filter({ hasText: /^\d+ sản phẩm$/ })).toBeVisible();
    await page.getByLabel("Sắp xếp").selectOption("price_asc");
    await expect(page).toHaveURL(/sort=price_asc/);
    await expect(page.getByLabel("Sắp xếp")).toHaveValue("price_asc");
    await page.goto("/tim-kiem?sort=price_desc&inStock=true");
    await expect(page.getByLabel("Sắp xếp")).toHaveValue("price_desc");
  });

  test("chân trang mở Điều khoản dịch vụ, mục lục nhảy tới từng Điều", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: "Điều khoản dịch vụ" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Điều khoản dịch vụ" })).toBeVisible();
    await expect(page.getByText(/Phiên bản 1\.0, hiệu lực từ/)).toBeVisible();
    await page.getByRole("navigation", { name: "Mục lục" }).getByRole("link", { name: /^Điều 11\./ }).click();
    await expect(page).toHaveURL(/#dieu-11$/);
  });
});
