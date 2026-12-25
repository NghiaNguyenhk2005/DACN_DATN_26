import { expect, test } from "@playwright/test";
import { SHOP_URL } from "../../playwright.config";

test("manifest đủ điều kiện cài đặt và biểu tượng tải được", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator("link[rel='manifest']").getAttribute("href");
  const manifest = await (await request.get(new URL(href!, SHOP_URL).href)).json();
  expect(manifest).toMatchObject({ short_name: "Farmery", display: "standalone", start_url: "/", lang: "vi" });
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, SHOP_URL).href);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  }
});

test("mất mạng thì hiện trang báo mất kết nối, có mạng lại thì vào được trang cũ", async ({ page, context }) => {
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  // Chế độ offline áp lên service worker chậm hơn lên trang: chờ tới khi chính nó không ra mạng được.
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  await expect
    .poll(() => worker.evaluate(() => fetch("/manifest.webmanifest", { cache: "no-store" }).then(() => "có mạng", () => "mất mạng")))
    .toBe("mất mạng");
  await page.goto("/tim-kiem?q=dau");
  await expect(page.getByRole("heading", { name: "Bạn đang mất kết nối mạng" })).toBeVisible();
  await context.setOffline(false);
  await page.getByRole("button", { name: "Thử lại" }).click();
  await expect(page).toHaveURL(/\/tim-kiem\?q=dau/);
  await expect(page.getByRole("heading", { name: "Bạn đang mất kết nối mạng" })).toHaveCount(0);
});
