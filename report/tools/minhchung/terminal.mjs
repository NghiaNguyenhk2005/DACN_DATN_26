// MC_DATE đặt ngày của lượt đo ghi trên ảnh.
// Dựng ảnh kiểu cửa sổ terminal từ đầu ra đã lưu của các lượt đo (đọc thẳng tệp nguồn, không gõ số). Chạy:
// node terminal.mjs k6 <thư mục k6> | pg <.pg.tsv> <run-levels.sh> | ai <ai-eval-at-k.json> <log jest>
//   | forecast <SUMMARY.md> <thời điểm> | jest <log> <thời điểm> | ci|ci-kt <log gh> <thời điểm>
import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { fitWidth, HERE, redact, renderTerminal } from "./lib.mjs";

const [kind, ...src] = process.argv.slice(2);
const MEASURED = process.env.MC_DATE ?? "10/12/2026";
const read = (p) => redact(readFileSync(p, "utf8")).replace(/\r/g, "");
const trimBlank = (ls) => {
  while (ls.length && !ls[0].trim()) ls.shift();
  while (ls.length && !ls.at(-1).trim()) ls.pop();
  return ls;
};

if (kind === "k6") {
  const dir = src[0];
  const runLog = read(src[1] ?? resolve(dir, "run-levels.log"));
  const at = (tag) => runLog.match(new RegExp(`== ${tag} (\\d\\d:\\d\\d:\\d\\d)`))?.[1] ?? "?";
  for (const [tag, out, label] of [
    ["browse-200vu-r1", "mc-k6-200vu.png", "kịch bản duyệt + đặt đơn, 200 concurrent users, lượt 1/3"],
    ["oversell-r1", "mc-k6-oversell.png", "kịch bản chống bán vượt, 50 vòng × 50 yêu cầu, lượt 1/3"],
  ]) {
    // Gộp các dòng trống liên tiếp thành một để ảnh vừa một trang; nội dung chữ giữ nguyên.
    const lines = trimBlank(read(resolve(dir, `${tag}.txt`)).replace(/\n{3,}/g, "\n\n").split("\n"));
    await renderTerminal({
      file: out,
      title: `k6 run — ${label}`,
      lines,
      width: fitWidth(lines),
      highlight: [/✓ '/, /http_req_failed\.+:/, /oversell_violations\.+:/, /orders_accepted\.+:/, /orders_rejected/, /\{ scenario:browse \}\.+: avg/, /\{ name:orders_create \}\.+: avg/],
      note: `Đầu ra tổng kết k6 lưu lại của lượt đo ngày ${MEASURED}, bắt đầu ${at(tag)} (tệp ${tag}.txt).`,
    });
  }
} else if (kind === "pg") {
  const [tsv, script] = src;
  const sql = readFileSync(script, "utf8").match(/"(select calls,[^"]+)"/)[1].replace(/\\s/g, "\\s");
  const rows = read(tsv).trim().split("\n").map((l) => l.split("\t"));
  const tag = basename(tsv).replace(".pg.tsv", "");
  await renderTerminal({
    file: "mc-pg-top5.png",
    title: `psql — pg_stat_statements sau lượt ${tag.replace("browse-", "").replace("vu-r", " người dùng, lượt ")}`,
    lines: ["farmery=# " + sql],
    table: { head: ["calls", "mean_exec_time", "total_exec_time", "query (160 ký tự đầu); thời gian tính bằng ms"], rows, hlRow: (r) => /FOR UPDATE/.test(r[3]) },
    width: 960,
    note: `Đầu ra lưu lại của lượt đo ngày ${MEASURED} (tệp ${basename(tsv)}); thống kê được xóa trước mỗi lượt.`,
  });
} else if (kind === "ai") {
  const [jsonPath, logPath] = src;
  const d = JSON.parse(readFileSync(jsonPath, "utf8"));
  const f = (v) => (v == null ? "  —  " : v.toFixed(4));
  const pad = (s, n) => String(s).padEnd(n);
  const lines = [
    `$ jest test/ai-eval.e2e-spec.ts   (embedder ${d.embedder.model}, ${d.corpus.products} sản phẩm)`,
    `generatedAt ${d.generatedAt}`,
    "",
    "TÌM KIẾM — trung bình trên câu trong danh mục; P@k = trúng trong k đầu / k (precisionStrict)",
    `${pad("tập", 15)}${pad("chế độ", 9)}${["P@1", "P@5", "R@5", "R@10", "N@5", "N@10", "HR@5", "MRR"].map((h) => pad(h, 8)).join("")}rỗng ngoài DM (số câu)`,
  ];
  for (const set of ["dev", "test", "heldout", "extension"]) {
    for (const mode of ["keyword", "vector", "hybrid"]) {
      const m = d.search[set][mode];
      const a = m.atK;
      const cells = [a[1].precisionStrict, a[5].precisionStrict, a[5].recall, a[10].recall, a[5].ndcg, a[10].ndcg, a[5].hitRate, m.mrr];
      lines.push(`${pad(mode === "keyword" ? `${set} (${m.cases})` : "", 15)}${pad(mode, 9)}${cells.map((c) => pad(f(c), 8)).join("")}${f(m.outOfCatalogEmpty)} (${m.outOfCatalogCases})`);
    }
  }
  lines.push("", `SẢN PHẨM TƯƠNG TỰ — ${d.similar.products} sản phẩm, ngưỡng cosine ${d.similar.minSimSimilar}`);
  lines.push(`${pad("cách gợi ý", 24)}${["P@1", "P@3", "P@5", "R@5", "R@10", "N@5", "N@10", "HR@5"].map((h) => pad(h, 8)).join("")}độ dài DS`);
  for (const mode of ["category", "vector", "hybrid"]) {
    const m = d.similar.modes[mode];
    const a = m.atK;
    const cells = [a[1].precisionStrict, a[3].precisionStrict, a[5].precisionStrict, a[5].recall, a[10].recall, a[5].ndcg, a[10].ndcg, a[5].hitRate];
    lines.push(`${pad(mode, 24)}${cells.map((c) => pad(f(c), 8)).join("")}${m.meanListLength}`);
  }
  lines.push("", ...trimBlank(read(logPath).split("\n")));
  await renderTerminal({
    file: "mc-ai-eval.png",
    title: `Bộ đo AI (Jest, dịch vụ nhúng BGE-M3 thật) — lượt ngày ${MEASURED}`,
    lines,
    width: 960,
    fontPx: 15,
    highlight: [/^ +hybrid/, /^hybrid/],
    note: `Bảng in lại nguyên giá trị (4 chữ số) từ tệp kết quả JSON bộ đo ghi ra ở lượt ${MEASURED}; các dòng cuối là tổng kết Jest của cùng lượt (tỷ lệ rỗng ngoài DM: tỷ lệ câu ngoài danh mục trả rỗng).`,
  });
} else if (kind === "forecast") {
  const [summary, when] = src;
  const md = readFileSync(summary, "utf8").replace(/\r/g, "");
  const section = (h) => md.split(/\n(?=### )/).find((s) => s.startsWith(`### ${h}`)).trim().split("\n");
  const lines = [
    `$ python run_split.py --outdir <thư mục tạm>   (${when})`,
    "$ type <thư mục tạm>\\SUMMARY.md   (trích hai bảng, chuỗi nối điểm gãy)",
    "",
    ...section("Validation: MAPE"),
    "",
    ...section("Test: MAPE"),
  ];
  await renderTerminal({
    file: "mc-forecast-split.png",
    title: "Dự báo giá — chia train / validation / test, chạy lại",
    lines,
    width: fitWidth(lines),
    highlight: [/^###/],
    note: "Trích nguyên văn tệp tổng kết do script sinh ở lần chạy lại; ô có dấu ** là mô hình được chọn trên validation.",
  });
} else if (kind === "jest") {
  const [logPath, when] = src;
  // Toàn bộ đầu ra (độ phủ dạng text-summary của cấu hình Jest), bỏ dòng "exit" do lệnh bọc ghi thêm.
  const lines = ["$ pnpm --filter api test   (không đặt DATABASE_URL)", ...trimBlank(read(logPath).split("\n").filter((l) => !/^exit \d+$/.test(l)))];
  await renderTerminal({
    file: "mc-jest.png",
    title: `Jest — kiểm thử máy chủ API, chạy lại ${when}`,
    lines,
    width: fitWidth(lines),
    highlight: [/^Test Suites:/, /^Tests:/, /^(Statements|Branches|Functions|Lines) +:/],
    note: `Đầu ra thật của lần chạy lại ${when} (exit 0); ngưỡng độ phủ trong cấu hình Jest: ${(({ statements, branches, functions, lines: ln }) => `câu lệnh ${statements}%, nhánh ${branches}%, hàm ${functions}%, dòng ${ln}%`)(JSON.parse(readFileSync(resolve(HERE, "../../../apps/api/package.json"), "utf8")).jest.coverageThreshold.global)}.`,
  });
} else if (kind === "ci" || kind === "ci-kt") {
  const [logPath, when] = src;
  const lines = trimBlank(read(logPath).replace(/[\w-]+\/DACN_DATN_26/g, "<chủ kho>/DACN_DATN_26").split("\n"));
  await renderTerminal({
    file: kind === "ci" ? "mc-ci.png" : "kt-ci.png",
    title: `GitHub Actions qua gh CLI — ${when}`,
    lines,
    width: fitWidth(lines),
    highlight: [/✓/, /completed\s+success/],
    note: `Đầu ra thật của gh run list / gh run view lúc ${when}.`,
  });
} else {
  throw new Error(`Loại không hỗ trợ: ${kind}`);
}
