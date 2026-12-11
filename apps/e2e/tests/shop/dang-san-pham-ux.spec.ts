import { expect, test, type Page } from "@playwright/test";
import resetDemo from "../global-setup";
import { loginShop } from "../helpers";

test.beforeEach(() => resetDemo());

async function openForm(page: Page) {
  await loginShop(page, "nongdan@example.com");
  await page.goto("/nha-cung-cap/san-pham/tao-moi");
  await expect(page.getByRole("heading", { name: "Đăng sản phẩm" })).toBeVisible();
}

test.describe("Shop — đăng sản phẩm", () => {
  test("gõ vào ô danh mục chỉ còn mục khớp", async ({ page }) => {
    await openForm(page);
    const box = page.getByRole("combobox", { name: /Danh mục/ });
    await box.click();
    const all = await page.getByRole("option").count();

    await box.fill("dâu");
    await expect.poll(() => page.getByRole("option").count()).toBeLessThan(all);
    const labels = await page.getByRole("option").allInnerTexts();
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) expect(label.toLowerCase()).toContain("dâu");

    await box.fill("zzzz");
    await expect(page.getByText("Không có danh mục khớp.")).toBeVisible();
  });

  test("thẻ xem trước theo dữ liệu đang nhập; loại chứng nhận chưa khai được thu gọn", async ({ page }) => {
    await openForm(page);
    const preview = page.getByRole("region", { name: "Xem trước" });
    await page.getByLabel(/Tên sản phẩm/).fill("Dâu tây thử");
    await page.getByLabel(/Đơn vị bán/).fill("hộp 125g");
    await page.getByLabel(/Giá bán lẻ tham khảo/).fill("45000");
    await expect(preview.getByText("Dâu tây thử")).toBeVisible();
    await expect(preview.getByText("45.000₫")).toBeVisible();
    await expect(preview.getByText("/ hộp 125g")).toBeVisible();

    await page.getByRole("checkbox", { name: /VietGAP/ }).check();
    await expect(preview.getByText("VietGAP")).toBeVisible();

    await expect(page.getByRole("button", { name: "Thêm chứng nhận" }).first()).toBeHidden();
    await page.getByText(/Chứng nhận khác chưa khai/).click();
    await expect(page.getByRole("button", { name: "Thêm chứng nhận" }).first()).toBeVisible();
  });
});
