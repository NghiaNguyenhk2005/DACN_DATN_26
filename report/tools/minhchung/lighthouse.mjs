// Dựng báo cáo HTML Lighthouse từ JSON đã lưu (bộ sinh báo cáo của gói lighthouse trong apps/e2e), mở bằng Chromium
// của Playwright, chụp hai vùng của phần đầu báo cáo: thanh địa chỉ + bốn vòng điểm, và bảng chỉ số.
// Chạy: node report/tools/minhchung/lighthouse.mjs <thư mục JSON Lighthouse>
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, e2eRequire, OUT_DIR } from "./lib.mjs";

const SRC = process.argv[2];
if (!SRC) throw new Error("Thiếu thư mục JSON Lighthouse");
const { ReportGenerator } = await import(pathToFileURL(e2eRequire.resolve("lighthouse/report/generator/report-generator.js")).href);

// Lượt có điểm hiệu năng bằng trung vị 3 lượt của trang đó.
const FIGS = [
  { out: "mc-lh-shop-home-mobile.png", runs: [{ json: "shop-home-mobile-2.json" }] },
  { out: "mc-lh-shop-product-mobile.png", runs: [{ json: "shop-product-mobile-3.json" }] },
  { out: "mc-lh-shop-trace-mobile.png", runs: [{ json: "shop-trace-mobile-2.json" }] },
  {
    out: "mc-lh-admin-orders.png",
    runs: [
      { json: "admin-orders-desktop-1.json", label: "Cấu hình máy tính (desktop), lượt 1/3" },
      { json: "admin-orders-mobile-2.json", label: "Cấu hình điện thoại (mobile), lượt 2/3" },
    ],
  },
];
const W = 760;
const tmp = mkdtempSync(join(tmpdir(), "mc-lh-"));
const browser = await chromium.launch();

async function shoot(json) {
  const lhr = JSON.parse(readFileSync(resolve(SRC, json), "utf8"));
  const file = join(tmp, json.replace(".json", ".html"));
  writeFileSync(file, ReportGenerator.generateReportHtml(lhr));
  const page = await browser.newPage({ viewport: { width: W, height: 1400 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(file).href);
  await page.waitForSelector(".lh-metrics-container");
  await page.waitForTimeout(2500); // chờ vòng điểm chạy xong hiệu ứng
  const box = async (s) => page.locator(s).first().boundingBox();
  const head = await box(".lh-scores-header");
  const group = await box(".lh-audit-group--metrics");
  const metrics = await box(".lh-metrics-container");
  const from = group.y - 4;
  const top = await page.screenshot({ clip: { x: 0, y: 0, width: W, height: head.y + head.height + 8 } });
  const bottom = await page.screenshot({ clip: { x: 0, y: from, width: W, height: metrics.y + metrics.height + 10 - from } });
  await page.close();
  console.log(json, lhr.finalDisplayedUrl, lhr.fetchTime, "perf", Math.round(lhr.categories.performance.score * 100));
  return [top, bottom];
}

for (const fig of FIGS) {
  let parts = "";
  for (const run of fig.runs) {
    const [top, bottom] = await shoot(run.json);
    const img = (b) => `<img src="data:image/png;base64,${b.toString("base64")}" style="width:${W}px;display:block">`;
    parts += `${run.label ? `<div class="lab">${run.label}</div>` : ""}${img(top)}<div class="cut"></div>${img(bottom)}`;
  }
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:#fff} #f{width:${W}px;border:1px solid #c9c9c9}
    .cut{border-top:2px dashed #b0b0b0;margin:2px 0}
    .lab{background:#3a3f4b;color:#fff;font:600 15px "Segoe UI",Arial,sans-serif;padding:5px 10px}
  </style></head><body><div id="f">${parts}</div></body></html>`;
  const page = await browser.newPage({ viewport: { width: W + 20, height: 800 }, deviceScaleFactor: 2 });
  await page.setContent(html);
  await page.locator("#f").screenshot({ path: resolve(OUT_DIR, fig.out) });
  await page.close();
}
await browser.close();
