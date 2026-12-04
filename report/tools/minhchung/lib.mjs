// Dùng chung cho các script dựng ảnh minh chứng (Phụ lục minh chứng): nạp Playwright/Lighthouse từ apps/e2e,
// che thông tin máy, dựng "cửa sổ terminal" từ văn bản nguyên văn rồi chụp PNG.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO = resolve(HERE, "../../..");
export const OUT_DIR = resolve(REPO, "report/image/minhchung");
export const e2eRequire = createRequire(resolve(REPO, "apps/e2e/package.json"));
export const { chromium } = e2eRequire("@playwright/test");

mkdirSync(OUT_DIR, { recursive: true });

// Che đường dẫn chứa tên người dùng, email, IP nội bộ; giữ nguyên mọi con số khác.
export function redact(text) {
  return text
    .replace(/\x1b\[[0-9;]*m/g, "")
    .replace(/[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s"']+/gi, "C:\\Users\\<người dùng>")
    .replace(/\/c\/Users\/[^/\s"']+/gi, "/c/Users/<người dùng>")
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}\b/g, "<email>")
    .replace(/\b(10|172|192)\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, "<IP nội bộ>");
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// lines: các dòng văn bản (đã redact), in nguyên văn. table: { head, rows, hlRow } in sau phần lines dạng bảng psql.
// title: chữ trên thanh tiêu đề cửa sổ. note: dòng ghi nguồn ở chân ảnh. highlight: chuỗi/regex tô vàng dòng khớp.
export async function renderTerminal({ file, title, lines = [], note, width = 900, fontPx = 15, highlight = [], table }) {
  const body = lines
    .map((l) => {
      const hit = highlight.some((h) => (h instanceof RegExp ? h.test(l) : l.includes(h)));
      return hit ? `<span class="hl">${esc(l)}</span>` : esc(l);
    })
    .join("\n");
  const tbl = table
    ? `<table><tr>${table.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${table.rows
        .map((r) => `<tr${table.hlRow?.(r) ? ' class="hl"' : ""}>${r.map((c) => `<td>${esc(String(c))}</td>`).join("")}</tr>`)
        .join("")}</table>`
    : "";
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:#fff;}
    .win{width:${width}px;background:#1e1f24;border-radius:8px;overflow:hidden;font-family:Consolas,"Cascadia Mono","DejaVu Sans Mono",monospace;}
    .bar{background:#35363c;color:#d6d6d6;font:15px "Segoe UI",Arial,sans-serif;padding:7px 12px;display:flex;align-items:center;gap:7px}
    .dot{width:11px;height:11px;border-radius:50%;display:inline-block}
    pre{margin:0;padding:12px 16px 14px;color:#e6e6e6;font-size:${fontPx}px;line-height:1.22;white-space:pre-wrap;word-break:break-all;font-family:inherit}
    .hl{color:#ffd866;font-weight:bold}
    table{border-collapse:collapse;margin:0 16px 14px;width:calc(100% - 32px);color:#e6e6e6;font-size:${fontPx}px;font-family:inherit}
    th,td{border:1px solid #555;padding:3px 7px;vertical-align:top;text-align:left;word-break:break-all}
    th{color:#9cdcfe;font-weight:normal;white-space:nowrap;word-break:normal}
    td.n{text-align:right;white-space:nowrap}
    .note{background:#2a2b30;color:#b4b4b4;font:15px "Segoe UI",Arial,sans-serif;padding:6px 14px}
  </style></head><body><div class="win" id="w">
    <div class="bar"><span class="dot" style="background:#ff5f56"></span><span class="dot" style="background:#ffbd2e"></span><span class="dot" style="background:#27c93f"></span><span style="margin-left:8px">${esc(title)}</span></div>
    ${lines.length ? `<pre>${body}</pre>` : ""}${tbl.replace(/<td>(-?[\d.,%]+)<\/td>/g, '<td class="n">$1</td>')}${note ? `<div class="note">${esc(note)}</div>` : ""}
  </div></body></html>`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: width + 20, height: 600 }, deviceScaleFactor: 2 });
  await page.setContent(html);
  await page.locator("#w").screenshot({ path: resolve(OUT_DIR, file) });
  await browser.close();
  console.log(file);
}

// Bề rộng cửa sổ vừa dòng dài nhất (Consolas 15px ~ 8,25px/ký tự), trần 960px để chữ in ở 16 cm không dưới 7pt.
export const fitWidth = (lines, min = 760) => Math.min(960, Math.max(min, Math.ceil(Math.max(...lines.map((l) => l.length)) * 8.25 + 40)));
