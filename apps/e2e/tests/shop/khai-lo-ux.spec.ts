import { expect, test, type Page } from "@playwright/test";
import resetDemo from "../global-setup";
import { loginShop } from "../helpers";

test.beforeEach(() => resetDemo());

async function openForm(page: Page) {
  await loginShop(page, "nongdan@example.com");
  await page.goto("/nha-cung-cap/lo-hang/tao-moi");
  await expect(page.getByRole("heading", { name: "Khai báo lô thu hoạch" })).toBeVisible();
}

const createdUrl = /\/nha-cung-cap\/lo-hang\/[^/?]+\?thanh-cong=1/;

test.describe("Shop — khai báo lô", () => {
  test("màn hẹp: bấm Gửi duyệt hiện tóm tắt, xác nhận mới gửi", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openForm(page);
    await page.getByLabel(/Sản lượng/).fill("120");

    await page.getByRole("button", { name: "Gửi duyệt", exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "Xem lại trước khi gửi" });
    await expect(sheet.getByText(/^120 /)).toBeVisible();
    await expect(page).toHaveURL(/\/tao-moi/);

    await sheet.getByRole("button", { name: "Sửa lại" }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByLabel(/Sản lượng/)).toHaveValue("120");

    await page.getByRole("button", { name: "Gửi duyệt", exact: true }).click();
    await sheet.getByRole("button", { name: "Xác nhận gửi" }).click();
    await expect(page).toHaveURL(createdUrl, { timeout: 15_000 });
  });

  test("màn rộng: cột Xem lại cập nhật theo ô nhập; lô mới tạo mở sẵn form nhật ký thu hoạch", async ({ page }) => {
    await openForm(page);
    const review = page.getByRole("region", { name: "Xem lại" });
    await expect(review.getByText("Chưa nhập")).toBeVisible();
    await page.getByLabel(/Sản lượng/).fill("120");
    await expect(review.getByText(/^120 /)).toBeVisible();

    await page.getByRole("button", { name: "Gửi duyệt", exact: true }).click();
    await expect(page).toHaveURL(createdUrl, { timeout: 15_000 });
    await expect(page.getByLabel(/Mô tả chi tiết công việc canh tác/)).toBeVisible();
    await expect(page.getByLabel(/Loại hoạt động canh tác/)).toHaveValue("harvest");
    await expect(page.getByText("Thu hồi", { exact: true })).toHaveCount(0);
  });

  test("sản lượng lớn bất thường: có cảnh báo nhưng vẫn gửi được", async ({ page }) => {
    await openForm(page);
    const warning = page.getByRole("status").filter({ hasText: "lần trung bình các lô trước" });
    await page.getByLabel(/Sản lượng/).fill("1");
    await expect(warning).toHaveCount(0);
    await page.getByLabel(/Sản lượng/).fill("999999");
    await expect(warning).toBeVisible();

    await page.getByRole("button", { name: "Gửi duyệt", exact: true }).click();
    await expect(page).toHaveURL(createdUrl, { timeout: 15_000 });
  });

  test("chip ngày đổi ngày thu hoạch; cảnh báo chứng nhận có nút rút hạn sử dụng", async ({ page }) => {
    await openForm(page);
    const harvest = page.locator("[name=harvestDate]");
    const today = await harvest.inputValue();
    await page.getByRole("button", { name: /^Hôm qua/ }).click();
    expect(Date.parse(today) - Date.parse(await harvest.inputValue())).toBe(86_400_000);

    const bestBefore = page.locator("[name=bestBefore]");
    await bestBefore.fill("2099-01-01");
    const shorten = page.getByRole("button", { name: /^Rút hạn sử dụng về/ }).first();
    await shorten.click();
    expect(Date.parse(await bestBefore.inputValue())).toBeLessThan(Date.parse("2099-01-01"));
  });

  test("vào từ một sản phẩm: hiện thẻ sản phẩm, vẫn đổi được", async ({ page }) => {
    await openForm(page);
    const select = page.locator("select[name=productId]");
    const productId = await select.locator("option").nth(1).getAttribute("value");
    const name = (await select.locator("option").nth(1).innerText()).trim();

    await page.goto(`/nha-cung-cap/lo-hang/tao-moi?productId=${productId}`);
    await expect(select).toHaveCount(0);
    await expect(page.locator("input[name=productId]")).toHaveValue(productId!);
    await expect(page.locator("form").getByText(name, { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Đổi sản phẩm" }).click();
    await expect(select).toHaveValue(productId!);
  });
});
