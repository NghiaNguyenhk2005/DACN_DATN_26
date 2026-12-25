import { expect, test, type Page } from "@playwright/test";
import resetDemo from "../global-setup";
import { loginShop } from "../helpers";

test.beforeEach(() => resetDemo());

const TABS = ["Tổng quan", "Lô hàng", "Sản phẩm", "Đơn thu mua", "Báo giá sỉ", "Hồ sơ"];

const nav = (page: Page) => page.getByRole("navigation", { name: "Khu nhà cung cấp" });
const tab = (page: Page, label: string) => nav(page).getByRole("link", { name: new RegExp(`^${label}`) });

test.describe("Shop — điều hướng khu nhà cung cấp", () => {
  test("điện thoại: thấy hết mục điều hướng; form khai lô hiện tiêu đề ngay màn đầu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginShop(page, "nongdan@example.com");
    await page.goto("/nha-cung-cap");
    for (const label of TABS) {
      await expect(tab(page, label)).toBeVisible();
      const box = (await tab(page, label).boundingBox())!;
      expect(box.x, label).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, label).toBeLessThanOrEqual(390);
      expect(box.y + box.height, label).toBeLessThanOrEqual(844);
    }

    await page.goto("/nha-cung-cap/lo-hang/tao-moi");
    const heading = page.getByRole("heading", { name: "Khai báo lô thu hoạch" });
    await expect(heading).toBeVisible();
    expect((await heading.boundingBox())!.y).toBeLessThanOrEqual(260);
  });

  test("trang báo giá sáng đúng mục Báo giá sỉ", async ({ page }) => {
    await loginShop(page, "nongdan@example.com");
    await page.goto("/nha-cung-cap/bao-gia");
    await expect(tab(page, "Báo giá sỉ")).toHaveAttribute("aria-current", "page");
    await expect(tab(page, "Tổng quan")).not.toHaveAttribute("aria-current", "page");
  });

  test("tổng quan: ô có việc đổi màu và bấm sang đúng chỗ", async ({ page }) => {
    await loginShop(page, "nongdan@example.com");
    await page.goto("/nha-cung-cap");
    const card = (title: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
    await expect(card("Lô hàng")).toHaveAttribute("data-tone", "bad");
    await expect(card("Đơn thu mua")).toHaveAttribute("data-tone", "warn");
    await expect(card("Sản phẩm")).toHaveAttribute("data-tone", "plain");

    await card("Đơn thu mua").getByRole("link", { name: "Xử lý đơn" }).click();
    await expect(page).toHaveURL("/nha-cung-cap/don-thu-mua");
  });

  test("khu nhà cung cấp bỏ phần dành cho người mua, trang chủ vẫn giữ", async ({ page }) => {
    await loginShop(page, "nongdan@example.com");
    await page.goto("/nha-cung-cap");
    await expect(nav(page)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Danh mục" })).toHaveCount(0);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);

    await page.getByRole("link", { name: "Farmery — trang chủ" }).click();
    await expect(page.getByRole("navigation", { name: "Danh mục" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });
});
