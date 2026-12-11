import { expect, test } from "@playwright/test";
import resetDemo from "../global-setup";
import { loginShop } from "../helpers";

test.beforeEach(() => resetDemo());

test.describe("Shop — báo giá sỉ và đơn thu mua của nhà cung cấp", () => {
  test("yêu cầu cần xử lý xếp trên đầu; nhập giá thấy thành tiền trước khi gửi", async ({ page }) => {
    await loginShop(page, "seller@farmery.vn");
    await page.goto("/nha-cung-cap/bao-gia");
    const card = page.getByRole("listitem").filter({ hasText: "Mã RFQ: #8001" });
    await expect(card).toHaveAttribute("data-can-xu-ly", "true");
    await expect(page.getByRole("listitem").filter({ hasText: "Mã RFQ" }).first()).toHaveAttribute("data-can-xu-ly", "true");

    await card.getByRole("button", { name: "Báo giá", exact: true }).click();
    await card.getByLabel(/Đơn giá đề xuất/).fill("52000");
    await card.getByLabel(/Sản lượng đáp ứng/).fill("300");
    await expect(card.getByRole("status", { name: "Thành tiền" })).toContainText("15.600.000₫");

    await card.getByRole("button", { name: "Gửi báo giá cho khách sỉ" }).click();
    await expect(card.getByText("Đã gửi báo giá cho doanh nghiệp mua sỉ.")).toBeVisible();
  });

  test("đơn thu mua chờ xác nhận ở trên cùng; xác nhận phải qua bước xem lại", async ({ page }) => {
    await loginShop(page, "seller@farmery.vn");
    await page.goto("/nha-cung-cap/don-thu-mua");
    const first = page.locator("[data-po]").first();
    await expect(first.getByText("Chờ xác nhận", { exact: true })).toBeVisible();
    const code = await first.getAttribute("data-po");
    const card = page.locator(`[data-po="${code}"]`);

    await card.getByRole("button", { name: "Xác nhận đơn thu mua" }).click();
    await expect(card.getByRole("group", { name: "Xác nhận giữ hàng" })).toBeVisible();
    await card.getByRole("button", { name: "Quay lại" }).click();
    await expect(card.getByText("Chờ xác nhận", { exact: true })).toBeVisible();

    await card.getByRole("button", { name: "Xác nhận đơn thu mua" }).click();
    await card.getByRole("button", { name: "Xác nhận giữ hàng" }).click();
    await expect(card.getByText("Đã xác nhận", { exact: true })).toBeVisible();
  });

  test("từ chối đơn thu mua phải ghi lý do, lý do hiện trên đơn", async ({ page }) => {
    await loginShop(page, "seller@farmery.vn");
    await page.goto("/nha-cung-cap/don-thu-mua");
    const code = await page.locator("[data-po]").first().getAttribute("data-po");
    const card = page.locator(`[data-po="${code}"]`);

    await card.getByRole("button", { name: "Từ chối", exact: true }).click();
    const send = card.getByRole("button", { name: "Gửi từ chối" });
    await expect(send).toBeDisabled();
    await card.getByLabel("Lý do từ chối").fill("Mưa lớn, chỉ thu được một nửa sản lượng.");
    await send.click();
    await expect(card.getByText("Lý do từ chối: Mưa lớn, chỉ thu được một nửa sản lượng.")).toBeVisible();
  });
});
