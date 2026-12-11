import { expect, test, type Browser, type Page } from "@playwright/test";
import { loginShop } from "../helpers";

async function newPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ locale: "vi-VN" });
  return context.newPage();
}

test.describe("Shop — tìm kiếm có gợi ý, hiểu câu tìm; mua sỉ", () => {
  test("câu tìm có cụm lọc được chuyển thành bộ lọc, còn link tìm nguyên văn", async ({ page }) => {
    await page.goto(`/tim-kiem?q=${encodeURIComponent("dâu tây hữu cơ dưới 200k")}`);
    await expect(page).toHaveURL(/cert=organic/);
    await expect(page).toHaveURL(/maxPrice=200000/);
    await expect(page.getByText("Đã chuyển phần mô tả trong câu tìm thành bộ lọc")).toBeVisible();
    await expect(page.getByRole("link", { name: /Tìm đúng nguyên văn/ })).toBeVisible();
  });

  test("gõ ở ô tìm kiếm hiện gợi ý, chọn bằng bàn phím mở trang sản phẩm", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("combobox", { name: "Tìm kiếm sản phẩm" });
    await box.fill("xa lach");
    const list = page.getByRole("listbox", { name: "Gợi ý tìm kiếm" });
    await expect(list.getByRole("option", { name: /Xà lách/ }).first()).toBeVisible();
    await box.press("ArrowDown");
    await box.press("Enter");
    await expect(page).toHaveURL(/\/san-pham\/.*xa-lach/);
  });

  test("doanh nghiệp mua sỉ gửi yêu cầu báo giá từ khung mua", async ({ page }) => {
    await loginShop(page, "khachsi@example.com");
    await page.goto("/san-pham/khoai-tay-17");
    await page.getByRole("radio", { name: "Mua sỉ" }).click();
    const buy = page.getByRole("complementary", { name: "Mua hàng" });
    await buy.getByLabel(/Sản lượng/).fill("300");
    await buy.getByRole("button", { name: "Gửi yêu cầu báo giá" }).click();
    await expect(buy.getByText(/Đã gửi tới/)).toBeVisible();
  });

  test("hợp đồng sỉ cần hai bên ký: khách sỉ ký trước, nhà cung cấp ký sau rồi mới thanh toán", async ({ browser }) => {
    // Hợp đồng nháp HD-2026-8003 có sẵn trong dữ liệu mẫu (xà lách, 7.600.000 ₫).
    const buyer = await newPage(browser);
    await loginShop(buyer, "khachsi@example.com");
    await buyer.goto("/khach-si");
    const buyerCard = buyer.locator("div.rounded-card", { hasText: "Mã RFQ: #8003" }).first();
    await buyerCard.getByRole("button", { name: /Phát mã OTP/ }).click();
    const buyerCode = (await buyerCard.getByText(/Mã demo:/).innerText()).match(/\d{6}/)![0];
    await buyerCard.getByPlaceholder("123456").fill(buyerCode);
    await buyerCard.getByRole("button", { name: "Ký xác nhận hợp đồng" }).click();
    await expect(buyerCard.getByText(/Chờ nhà cung cấp ký để hoàn tất/)).toBeVisible();
    await expect(buyerCard.getByRole("list", { name: "Chữ ký hợp đồng" })).toContainText("Nhà cung cấp: chưa ký");
    await expect(buyerCard.getByRole("button", { name: /Thanh toán ngay/ })).toHaveCount(0);

    const seller = await newPage(browser);
    await loginShop(seller, "seller@farmery.vn");
    await seller.goto("/nha-cung-cap/bao-gia");
    const sellerCard = seller.getByRole("listitem").filter({ hasText: "Mã RFQ: #8003" });
    await expect(sellerCard.getByRole("list", { name: "Chữ ký hợp đồng" })).toContainText(/Khách sỉ: đã ký lúc/);
    await sellerCard.getByRole("button", { name: "Ký hợp đồng" }).click();
    const sellerCode = (await sellerCard.getByText(/Mã demo:/).innerText()).match(/\d{6}/)![0];
    await sellerCard.getByPlaceholder("123456").fill(sellerCode);
    await sellerCard.getByRole("button", { name: "Xác nhận ký hợp đồng" }).click();
    await expect(sellerCard.getByText(/Hai bên đã đủ chữ ký/)).toBeVisible();
    await expect(sellerCard.getByRole("list", { name: "Chữ ký hợp đồng" })).toContainText(/Nhà cung cấp: đã ký lúc/);

    await buyer.reload();
    const paidCard = buyer.locator("div.rounded-card", { hasText: "Mã RFQ: #8003" }).first();
    await expect(paidCard.getByText(/đã đủ chữ ký hai bên/)).toBeVisible();
    const pay = paidCard.getByRole("button", { name: /Thanh toán ngay/ });
    await expect(pay).toBeDisabled();
    await paidCard.getByRole("button", { name: "Gửi OTP thanh toán", exact: true }).click();
    const paymentCode = (await paidCard.getByText(/Mã OTP demo [0-9]{6}/).innerText()).slice(-6);
    await paidCard.getByLabel("Mã OTP thanh toán").fill(paymentCode);
    await pay.click();
    await expect(paidCard.getByText(/Thanh toán thành công/)).toBeVisible();
  });
});
