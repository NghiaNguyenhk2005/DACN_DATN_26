// Mở báo cáo HTML của Playwright (thư mục do PLAYWRIGHT_HTML_OUTPUT_DIR chỉ định khi chạy pnpm e2e) và chụp trang tổng quan.
// Chạy: node report/tools/minhchung/playwright-report.mjs <thư mục báo cáo HTML>
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, OUT_DIR } from "./lib.mjs";

const dir = process.argv[2];
if (!dir) throw new Error("Thiếu thư mục báo cáo HTML của Playwright");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 780, height: 900 }, deviceScaleFactor: 2, locale: "vi-VN" });
await page.goto(pathToFileURL(resolve(dir, "index.html")).href);
await page.waitForSelector(".test-file-test");
await page.waitForTimeout(800);
// Thu gọn các nhóm tệp (bấm tiêu đề nhóm ngay trên báo cáo) để vừa một hình, giữ mở hai nhóm kịch bản đầu--cuối
// lô hàng và mua hàng. Tổng số ca vẫn hiện ở thanh lọc phía trên.
for (const h of await page.locator(".chip-header").all()) if (!/kich-ban\/(lo-hang|mua-hang)/.test(await h.innerText())) await h.click();
await page.waitForTimeout(400);
const last = await page.locator(".chip").last().boundingBox();
await page.screenshot({ path: resolve(OUT_DIR, "mc-playwright.png"), fullPage: true, clip: { x: 0, y: 0, width: 780, height: last.y + last.height + 16 } });
console.log("mc-playwright.png", await page.locator(".subnav-item").allInnerTexts());
await browser.close();
