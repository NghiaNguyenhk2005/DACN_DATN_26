import { expect, test, type Locator, type Page } from "@playwright/test";
import resetDemo from "../global-setup";
import { loginShop } from "../helpers";

test.beforeEach(() => resetDemo());

// Tắt kiểm tra của trình duyệt để dữ liệu sai tới được Server Action.
async function submitUnchecked(form: Locator, button: string) {
  await form.evaluate((f: HTMLFormElement) => (f.noValidate = true));
  await form.getByRole("button", { name: button, exact: true }).click();
}

const formWith = (page: Page, field: string) => page.locator("form").filter({ has: page.locator(`[name=${field}]`) });

test.describe("Shop — server báo lỗi thì form giữ nguyên dữ liệu đã nhập", () => {
  test("đăng sản phẩm", async ({ page }) => {
    await loginShop(page, "nongdan@example.com");
    await page.goto("/nha-cung-cap/san-pham/tao-moi");
    const form = formWith(page, "name");
    await form.locator("[name=name]").fill("A");
    const categoryBox = form.getByRole("combobox", { name: /Danh mục/ });
    await categoryBox.fill("dâu");
    await page.getByRole("option").first().click();
    const category = await form.locator("[name=categoryId]").inputValue();
    expect(category).not.toBe("");
    const categoryText = await categoryBox.inputValue();
    await form.locator("[name=unit]").fill("hộp 125g");
    await form.locator("[name=description]").fill("Trồng trong nhà màng.");
    await form.getByRole("checkbox", { name: /VietGAP/ }).check();

    await submitUnchecked(form, "Gửi duyệt");

    await expect(page.getByText("Tên sản phẩm cần từ 2 đến 200 ký tự.")).toBeVisible();
    await expect(form.locator("[name=name]")).toHaveValue("A");
    await expect(form.locator("[name=categoryId]")).toHaveValue(category);
    await expect(categoryBox).toHaveValue(categoryText);
    await expect(form.locator("[name=unit]")).toHaveValue("hộp 125g");
    await expect(form.locator("[name=description]")).toHaveValue("Trồng trong nhà màng.");
    await expect(form.getByRole("checkbox", { name: /VietGAP/ })).toBeChecked();
  });

  test("khai báo lô", async ({ page }) => {
    await loginShop(page, "nongdan@example.com");
    await page.goto("/nha-cung-cap/lo-hang/tao-moi");
    const form = formWith(page, "declaredQuantity");
    await form.locator("[name=productId]").selectOption({ index: 1 });
    const product = await form.locator("[name=productId]").inputValue();
    await form.locator("[name=declaredQuantity]").fill("-5");

    await submitUnchecked(form, "Gửi duyệt");

    await expect(page.getByText(/Sản lượng khai báo phải lớn hơn 0/)).toBeVisible();
    await expect(form.locator("[name=productId]")).toHaveValue(product);
    await expect(form.locator("[name=declaredQuantity]")).toHaveValue("-5");
  });

  test("chứng nhận: giữ dữ liệu khi lỗi, sửa lại thì gửi được và form được dọn", async ({ page }) => {
    await loginShop(page, "nongdan@example.com");
    await page.goto("/nha-cung-cap/ho-so");
    const form = formWith(page, "certificateNumber");
    await form.locator("[name=type]").selectOption({ index: 1 });
    const type = await form.locator("[name=type]").inputValue();
    await form.locator("[name=certificateNumber]").fill("CN-E2E-77");
    await form.locator("[name=issuingAuthority]").fill("Bureau Veritas Việt Nam");
    await form.locator("[name=issuedDate]").fill("2025-01-01");
    await form.locator("[name=expiryDate]").fill("2024-01-01");

    await submitUnchecked(form, "Gửi duyệt chứng nhận");

    await expect(page.getByText("Ngày hết hiệu lực phải sau ngày cấp.")).toBeVisible();
    await expect(form.locator("[name=type]")).toHaveValue(type);
    await expect(form.locator("[name=certificateNumber]")).toHaveValue("CN-E2E-77");
    await expect(form.locator("[name=issuingAuthority]")).toHaveValue("Bureau Veritas Việt Nam");
    await expect(form.locator("[name=issuedDate]")).toHaveValue("2025-01-01");
    await expect(form.locator("[name=expiryDate]")).toHaveValue("2024-01-01");

    await form.locator("[name=expiryDate]").fill("2029-01-01");
    await form.getByRole("button", { name: "Gửi duyệt chứng nhận" }).click();
    await expect(page.getByText(/Đã gửi chứng nhận/)).toBeVisible();
    await expect(form.locator("[name=certificateNumber]")).toHaveValue("");
  });

  test("nhật ký canh tác", async ({ page }) => {
    await loginShop(page, "nongdan@example.com");
    await page.goto("/nha-cung-cap/lo-hang?status=approved");
    await page.locator('main a[href^="/nha-cung-cap/lo-hang/"]:not([href*="tao-moi"])').first().click();
    await page.getByRole("button", { name: "Thêm nhật ký" }).click();
    const form = formWith(page, "description");
    await form.locator("[name=activity]").selectOption("harvest");
    await form.locator("[name=description]").fill("Thu hái đợt hai, 12 khay.");
    await form.locator("[name=activityDate]").fill("");

    await submitUnchecked(form, "Lưu nhật ký");

    await expect(page.getByText("Vui lòng chọn ngày thực hiện.")).toBeVisible();
    await expect(form.locator("[name=activity]")).toHaveValue("harvest");
    await expect(form.locator("[name=description]")).toHaveValue("Thu hái đợt hai, 12 khay.");
    await expect(form.locator("[name=activityDate]")).toHaveValue("");
  });

  test("địa chỉ giao hàng", async ({ page }) => {
    await loginShop(page, "khachle@example.com");
    await page.goto("/san-pham/dau-tay-1");
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click();
    await expect(page.getByText("Đã thêm vào giỏ").first()).toBeVisible();
    await page.goto("/thanh-toan");
    await page.getByRole("button", { name: "Thêm địa chỉ" }).click();
    const form = formWith(page, "recipientName");
    await form.locator("[name=recipientName]").fill("Lê Thị Thử");
    await form.locator("[name=phone]").fill("123");
    await form.locator("[name=addressLine]").fill("1 Lê Lợi");
    await form.locator("[name=ward]").fill("Phường Bến Thành");
    await form.locator("[name=isDefault]").check();

    await submitUnchecked(form, "Lưu địa chỉ");

    await expect(page.getByText("Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.")).toBeVisible();
    await expect(form.locator("[name=recipientName]")).toHaveValue("Lê Thị Thử");
    await expect(form.locator("[name=phone]")).toHaveValue("123");
    await expect(form.locator("[name=addressLine]")).toHaveValue("1 Lê Lợi");
    await expect(form.locator("[name=ward]")).toHaveValue("Phường Bến Thành");
    await expect(form.locator("[name=isDefault]")).toBeChecked();
  });
});
