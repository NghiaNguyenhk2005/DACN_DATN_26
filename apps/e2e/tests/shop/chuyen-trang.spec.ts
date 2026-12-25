import { expect, test } from "@playwright/test";
import { SHOP_URL } from "../../playwright.config";

test("mạng chậm: bấm sang trang khác thì có vạch báo đang chuyển, tới nơi thì tắt", async ({ page }) => {
  await page.goto(SHOP_URL);
  await page.route(/\/tim-kiem/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.continue();
  });
  const progress = page.getByRole("progressbar", { name: "Đang chuyển trang" });
  await expect(progress).toHaveCount(0);
  await page.getByRole("link", { name: "Đi chợ hôm nay" }).click();
  await expect(progress).toBeVisible();
  await expect(page).toHaveURL(/\/tim-kiem/);
  await expect(progress).toHaveCount(0);
});
