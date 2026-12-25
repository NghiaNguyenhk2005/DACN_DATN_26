// Đo Lighthouse (chế độ điều hướng) trên bản build production: shop (next start) và admin (vite preview).
// Mỗi trang × {mobile, desktop} × RUNS lượt, mỗi lượt một Chrome mới; ghi JSON/CSV tóm tắt (trung vị) và từng lượt.
// Chạy: node apps/e2e/lighthouse/run-lighthouse.mjs (API :4000 DEMO_MODE=true, shop :3000, admin :5173 đã bật).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import os from "node:os";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import puppeteer from "puppeteer-core";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "../../..");
const SHOP = process.env.SHOP_URL ?? "http://localhost:3000";
const ADMIN = process.env.ADMIN_URL ?? "http://localhost:5173";
const API = process.env.API_URL ?? "http://localhost:4000/api";
const RUNS = Number(process.env.RUNS ?? 3);
const OUT = resolve(process.env.OUT_DIR ?? resolve(ROOT, "report/data"));
const RAW = process.env.RAW_DIR ? resolve(process.env.RAW_DIR) : null;
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const ONLY = process.env.ONLY ? new Set(process.env.ONLY.split(",")) : null;

async function api(path, init = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

async function login(email) {
  const otp = await api("/auth/otp", { method: "POST", body: JSON.stringify({ email }) });
  return api("/auth/login", { method: "POST", body: JSON.stringify({ challengeId: otp.challengeId, code: otp.devCode ?? "123456" }) });
}

const product = (await api("/products?limit=1")).items[0];
const buyer = await login("khachle@example.com");
await api(`/cart/items/${product.listing.id}`, { method: "PUT", body: JSON.stringify({ quantity: 1 }), headers: { Authorization: `Bearer ${buyer.accessToken}` } });
const staff = await login("kiemduyet@farmery.vn");

const PAGES = [
  { id: "shop-home", app: "shop", name: "Trang chủ", url: `${SHOP}/` },
  { id: "shop-search", app: "shop", name: "Tìm kiếm", url: `${SHOP}/tim-kiem?q=${encodeURIComponent("dâu tây")}` },
  { id: "shop-product", app: "shop", name: "Chi tiết sản phẩm", url: `${SHOP}/san-pham/${product.slug ?? product.id}` },
  { id: "shop-cart", app: "shop", name: "Giỏ hàng (đã đăng nhập, 1 món)", url: `${SHOP}/gio-hang`, auth: "shop" },
  { id: "shop-trace", app: "shop", name: "Truy xuất QR", url: `${SHOP}/truy-xuat/TRC-DTDL-2610-01` },
  { id: "shop-login", app: "shop", name: "Đăng nhập", url: `${SHOP}/dang-nhap` },
  { id: "admin-login", app: "admin", name: "Đăng nhập nội bộ", url: `${ADMIN}/login` },
  { id: "admin-review", app: "admin", name: "Hàng đợi kiểm duyệt", url: `${ADMIN}/kiem-duyet`, auth: "admin" },
  { id: "admin-orders", app: "admin", name: "Đơn vận hành", url: `${ADMIN}/van-hanh`, auth: "admin" },
].filter((p) => !ONLY || ONLY.has(p.id));

const DEVICES = (process.env.DEVICES ?? "mobile,desktop").split(",");

async function prepare(browser, page) {
  const p = await browser.newPage();
  if (page.auth === "shop") {
    await browser.setCookie({ name: "farmery_token", value: buyer.accessToken, url: SHOP, httpOnly: true, sameSite: "Lax" });
  } else if (page.auth === "admin") {
    await p.goto(`${ADMIN}/login`, { waitUntil: "load" });
    await p.evaluate(
      ([token, me]) => {
        localStorage.setItem("farmery-admin-token", token);
        localStorage.setItem("farmery-admin-me", me);
      },
      [staff.accessToken, JSON.stringify(staff.user)],
    );
    await p.goto("about:blank");
  }
  return p;
}

let chromeVersion = null;
async function measure(page, device) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--no-default-browser-check"] });
  chromeVersion ??= await browser.version();
  try {
    const tab = await prepare(browser, page);
    const flags = { output: "json", logLevel: "error", disableStorageReset: Boolean(page.auth), onlyCategories: ["performance", "accessibility", "best-practices", "seo"] };
    const result = await lighthouse(page.url, flags, device === "desktop" ? desktopConfig : undefined, tab);
    const lhr = result.lhr;
    if (lhr.runtimeError) throw new Error(`${page.id} ${device}: ${lhr.runtimeError.code} ${lhr.runtimeError.message}`);
    const score = (k) => (lhr.categories[k]?.score == null ? null : Math.round(lhr.categories[k].score * 100));
    const num = (k) => lhr.audits[k]?.numericValue ?? null;
    return {
      result,
      row: {
        finalUrl: lhr.finalDisplayedUrl,
        performance: score("performance"),
        accessibility: score("accessibility"),
        bestPractices: score("best-practices"),
        seo: score("seo"),
        lcpMs: num("largest-contentful-paint"),
        cls: num("cumulative-layout-shift"),
        tbtMs: num("total-blocking-time"),
        fcpMs: num("first-contentful-paint"),
        siMs: num("speed-index"),
        warnings: lhr.runWarnings,
      },
    };
  } finally {
    await browser.close();
  }
}

const median = (xs) => {
  const v = xs.filter((x) => x !== null && x !== undefined).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const METRICS = ["performance", "accessibility", "bestPractices", "seo", "lcpMs", "cls", "tbtMs", "fcpMs", "siMs"];

const runs = [];
const summary = [];
for (const page of PAGES) {
  for (const device of DEVICES) {
    const rows = [];
    for (let i = 1; i <= RUNS; i++) {
      const { result, row } = await measure(page, device);
      rows.push(row);
      runs.push({ page: page.id, device, run: i, ...row });
      console.log(`${page.id} ${device} #${i}: P${row.performance} A${row.accessibility} BP${row.bestPractices} SEO${row.seo} LCP ${Math.round(row.lcpMs)} ms CLS ${row.cls?.toFixed(3)} TBT ${Math.round(row.tbtMs)} ms`);
      if (RAW) {
        mkdirSync(RAW, { recursive: true });
        writeFileSync(resolve(RAW, `${page.id}-${device}-${i}.json`), result.report);
      }
    }
    summary.push({ page: page.id, app: page.app, name: page.name, path: new URL(page.url).pathname, device, runs: rows.length, ...Object.fromEntries(METRICS.map((m) => [m, median(rows.map((r) => r[m]))])) });
  }
}

const commit = execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim();
const out = {
  generatedAt: new Date().toISOString(),
  commit,
  tool: { lighthouse: (await import("lighthouse/package.json", { with: { type: "json" } })).default.version, chrome: chromeVersion },
  mode: "navigation; mobile = cấu hình mặc định (Moto G Power, mạng chậm 4G giả lập, CPU ×4), desktop = desktop-config",
  build: { shop: "next build + next start (:3000)", admin: "vite build + vite preview (:5173)", api: "node dist/main.js, STORAGE=memory, DEMO_MODE=true" },
  machine: { cpu: os.cpus()[0]?.model, threads: os.cpus().length, ramGB: Math.round(os.totalmem() / 2 ** 30 * 10) / 10, os: `${os.type()} ${os.release()}` },
  notes: [
    "INP không đo được ở chế độ điều hướng (cần tương tác thật); dùng TBT làm chỉ số thay thế cho độ phản hồi.",
    "Số là trung vị của các lượt; mỗi lượt một Chrome headless mới, hồ sơ trống (trang cần đăng nhập được nạp sẵn cookie/localStorage).",
  ],
  runsPerPage: RUNS,
  summary,
  runs,
};
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, "lighthouse-summary.json"), `${JSON.stringify(out, null, 2)}\n`);
const header = ["page", "app", "device", ...METRICS];
const csv = [header.join(","), ...summary.map((s) => header.map((h) => (typeof s[h] === "number" && !Number.isInteger(s[h]) ? s[h].toFixed(h === "cls" ? 3 : 0) : s[h])).join(","))];
writeFileSync(resolve(OUT, "lighthouse-summary.csv"), `${csv.join("\n")}\n`);
console.log(`Đã ghi ${resolve(OUT, "lighthouse-summary.json")}`);
