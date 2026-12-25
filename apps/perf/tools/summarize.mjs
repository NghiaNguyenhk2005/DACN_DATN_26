// Gộp kết quả thô của run-levels.sh và run-stress.sh (summary k6, CPU/RAM, top truy vấn pg_stat_statements) thành JSON/CSV tóm tắt.
// Chạy: node apps/perf/tools/summarize.mjs <thư mục kết quả thô> [thư mục ra, mặc định report/data]
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import os from "node:os";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const RAW = resolve(process.argv[2] ?? "");
const OUT = resolve(process.argv[3] ?? resolve(ROOT, "report/data"));
const files = readdirSync(RAW).filter((f) => /^(browse|oversell)-.*\.json$/.test(f)).sort();

const read = (f) => JSON.parse(readFileSync(resolve(RAW, f), "utf8")).metrics;
const exitCode = (tag) => {
  const txt = resolve(RAW, `${tag}.txt`);
  const m = existsSync(txt) ? readFileSync(txt, "utf8").match(/k6 exit (\d+)/) : null;
  return m ? Number(m[1]) : null;
};
const topQuery = (tag) => {
  const f = resolve(RAW, `${tag}.pg.tsv`);
  if (!existsSync(f)) return null;
  const [calls, meanMs, totalMs, query] = readFileSync(f, "utf8").split("\n")[0].split("\t");
  return { calls: Number(calls), meanMs: Number(meanMs), totalMs: Number(totalMs), query };
};
const total = (rate) => (rate ? rate.passes + rate.fails : 0);
const r = (x, d = 2) => (x == null ? null : Number(x.toFixed(d)));
const ENDPOINTS = ["products_search", "products_list", "products_detail", "trace"];
const latency = (t) =>
  t ? { avg: r(t.avg), min: r(t.min), p50: r(t.med), p90: r(t["p(90)"]), p95: r(t["p(95)"]), p99: r(t["p(99)"]), max: r(t.max) } : null;
// CPU tính theo % của một nhân, RSS theo MB; lấy từ CSV của monitor.ps1.
const resources = (tag) => {
  const f = resolve(RAW, `${tag}.res.csv`);
  if (!existsSync(f)) return null;
  const rows = readFileSync(f, "utf8").trim().split(/\r?\n/).slice(1).map((l) => l.split(",").map(Number));
  if (!rows.length) return null;
  const cpu = rows.map((x) => x[0]);
  const rss = rows.map((x) => x[1]);
  return {
    cpuPercentAvg: Math.round(cpu.reduce((a, b) => a + b, 0) / cpu.length),
    cpuPercentMax: Math.max(...cpu),
    rssMBStart: rss[0],
    rssMBEnd: rss[rss.length - 1],
    rssMBMax: Math.max(...rss),
  };
};

const browse = [];
const oversell = [];
for (const f of files) {
  const tag = f.replace(/\.json$/, "");
  const m = read(f);
  if (tag.startsWith("browse")) {
    const [, vus, run] = tag.match(/browse-(\d+)vu-r(\d+)/);
    const d = m["http_req_duration{scenario:browse}"];
    const fail = m["http_req_failed{scenario:browse}"];
    const order = m["http_req_duration{name:orders_create}"];
    browse.push({
      vus: Number(vus),
      run: Number(run),
      k6Exit: exitCode(tag),
      browseRequests: total(fail),
      browseP95Ms: r(d["p(95)"]),
      browseMedMs: r(d.med),
      browseAvgMs: r(d.avg),
      browseMaxMs: r(d.max),
      browseErrorRate: r(fail.value, 4),
      totalRequests: m.http_reqs.count,
      totalRps: r(m.http_reqs.rate, 1),
      ordersCreated: total(m["http_req_failed{name:orders_create}"]),
      ordersP95Ms: r(order?.["p(95)"]),
      vusMax: m.vus_max?.max ?? m.vus_max?.value,
      browseLatencyMs: latency(d),
      ordersLatencyMs: latency(order),
      endpoints: Object.fromEntries(ENDPOINTS.map((e) => [e, latency(m[`http_req_duration{name:${e}}`])])),
      resources: resources(tag),
      topPgQuery: topQuery(tag),
    });
  } else {
    const run = Number(tag.match(/oversell-r(\d+)/)[1]);
    const c = (k) => m[k]?.count ?? 0;
    oversell.push({
      run,
      k6Exit: exitCode(tag),
      accepted: c("orders_accepted"),
      rejectedStockConflict: c("orders_rejected_stock_conflict"),
      unexpectedStatus: c("orders_unexpected_status"),
      oversellViolations: c("oversell_violations"),
      reservedMatchesAccepted: r(m.reserved_matches_accepted?.value, 4),
      ordersP95Ms: r(m["http_req_duration{name:orders_create}"]?.["p(95)"] ?? m.http_req_duration?.["p(95)"]),
      topPgQuery: topQuery(tag),
    });
  }
}

browse.sort((a, b) => a.vus - b.vus || a.run - b.run);
oversell.sort((a, b) => a.run - b.run);
const median = (xs) => {
  const v = xs.filter((x) => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  const k = Math.floor(v.length / 2);
  return v.length % 2 ? v[k] : (v[k - 1] + v[k]) / 2;
};
const medianOf = (objects) => {
  const list = objects.filter(Boolean);
  return list.length ? Object.fromEntries(Object.keys(list[0]).map((k) => [k, r(median(list.map((o) => o[k])))])) : null;
};
const levels = [...new Set(browse.map((b) => b.vus))].sort((a, b) => a - b).map((vus) => {
  const runs = browse.filter((b) => b.vus === vus);
  const pick = (k) => runs.map((x) => x[k]);
  return {
    vus,
    runs: runs.length,
    browseP95MsMedian: r(median(pick("browseP95Ms"))),
    browseP95MsRange: [Math.min(...pick("browseP95Ms")), Math.max(...pick("browseP95Ms"))],
    browseMedMsMedian: r(median(pick("browseMedMs"))),
    browseErrorRateMax: Math.max(...pick("browseErrorRate")),
    totalRpsMedian: r(median(pick("totalRps")), 1),
    allThresholdsPassed: runs.every((x) => x.k6Exit === 0),
    browseLatencyMsMedian: medianOf(runs.map((x) => x.browseLatencyMs)),
    ordersLatencyMsMedian: medianOf(runs.map((x) => x.ordersLatencyMs)),
    endpointsMedian: Object.fromEntries(ENDPOINTS.map((e) => [e, medianOf(runs.map((x) => x.endpoints[e]))])),
    resourcesMedian: medianOf(runs.map((x) => x.resources)),
  };
});

const machine = {
  cpu: os.cpus()[0]?.model.trim(),
  threads: os.cpus().length,
  ramGB: Math.round((os.totalmem() / 2 ** 30) * 10) / 10,
  os: `${os.type()} ${os.release()}`,
  node: process.version,
  k6: execSync("k6 version").toString().split("\n")[0].trim(),
  postgres: "pgvector/pgvector:pg17 trong Docker (docker compose, farmery-db)",
};
const out = {
  generatedAt: new Date().toISOString(),
  commit: execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim(),
  machine,
  setup: {
    api: "node dist/main.js; STORAGE=memory, INVENTORY_STORAGE=prisma (tồn kho PostgreSQL, FOR UPDATE), RATE_LIMIT_ENABLED=false, VALIDATE_RESPONSES=false, DEMO_MODE=true; API mới mỗi lượt",
    browse: "apps/perf/scenarios/browse.js -e VUS=n: tăng 20 s, giữ 60 s, giảm 10 s; chuỗi tìm kiếm → chi tiết → truy xuất đọc catalog TRONG BỘ NHỚ (tồn khả dụng đọc từ PostgreSQL); song song 4 người mua đặt đơn nhẹ",
    oversell: "apps/perf/scenarios/oversell.js -e BUYERS=50 -e ROUNDS=50; API LOADTEST_BUYERS=50; tồn 8 trên PostgreSQL",
    aiService: "tắt (không chạy apps/ai khi đo tải); không có AI_SERVICE_URL nên tìm kiếm dùng từ khóa + từ điển khái niệm",
    loadGenerator: "k6 chạy cùng máy với API và PostgreSQL",
    thresholds: "browse: p95 < 2 s, trung vị < 3 s, lỗi < 1%; oversell: 0 bán vượt",
  },
  notes: existsSync(resolve(RAW, "notes.txt")) ? readFileSync(resolve(RAW, "notes.txt"), "utf8").split(/\r?\n/).filter(Boolean) : [],
  levels,
  browseRuns: browse,
  oversellRuns: oversell,
};
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, "k6-load-levels.json"), `${JSON.stringify(out, null, 2)}\n`);
const cols = ["vus", "run", "k6Exit", "browseRequests", "browseP95Ms", "browseMedMs", "browseAvgMs", "browseMaxMs", "browseErrorRate", "totalRequests", "totalRps", "ordersCreated", "ordersP95Ms"];
writeFileSync(resolve(OUT, "k6-browse-levels.csv"), `${[cols.join(","), ...browse.map((b) => cols.map((c) => b[c]).join(","))].join("\n")}\n`);
const ocols = ["run", "k6Exit", "accepted", "rejectedStockConflict", "unexpectedStatus", "oversellViolations", "reservedMatchesAccepted", "ordersP95Ms"];
writeFileSync(resolve(OUT, "k6-oversell.csv"), `${[ocols.join(","), ...oversell.map((o) => ocols.map((c) => o[c]).join(","))].join("\n")}\n`);

const optional = (tag) => (existsSync(resolve(RAW, `${tag}.json`)) ? read(`${tag}.json`) : null);
const steps = readdirSync(RAW)
  .filter((f) => /^stress-\d+rps\.json$/.test(f))
  .map((f) => {
    const tag = f.replace(/\.json$/, "");
    const target = Number(tag.match(/\d+/)[0]);
    const m = read(f);
    const step = {
      targetRps: target,
      achievedRps: r(m.http_reqs.rate, 1),
      requests: m.http_reqs.count,
      errorRate: r(m.http_req_failed.value, 4),
      droppedIterations: m.dropped_iterations?.count ?? 0,
      vusMax: m.vus?.max ?? null,
      latencyMs: latency(m.http_req_duration),
      resources: resources(tag),
    };
    step.withinThresholds = step.latencyMs.p95 <= 2000 && step.errorRate <= 0.01 && step.achievedRps >= 0.9 * target;
    return step;
  })
  .sort((a, b) => a.targetRps - b.targetRps);
const spikeRaw = optional("spike");
const spike = spikeRaw && {
  requests: spikeRaw.http_reqs.count,
  phases: Object.fromEntries(
    ["before", "spike", "after"].map((p) => [p, { latencyMs: latency(spikeRaw[`latency_${p}`]), errorRate: r(spikeRaw[`errors_${p}`]?.value, 4) }]),
  ),
  resources: resources("spike"),
};
const soakRaw = optional("soak");
const soak = soakRaw && {
  requests: soakRaw.http_reqs.count,
  rps: r(soakRaw.http_reqs.rate, 1),
  errorRate: r(soakRaw["http_req_failed{scenario:browse}"].value, 4),
  latencyMs: latency(soakRaw["http_req_duration{scenario:browse}"]),
  resources: resources("soak"),
};
if (steps.length || spike || soak) {
  const passed = steps.filter((s) => s.withinThresholds);
  const stress = {
    generatedAt: out.generatedAt,
    commit: out.commit,
    machine,
    criteria: "đạt khi p95 <= 2000 ms, error rate <= 1% và throughput >= 90% mức yêu cầu",
    maxSustainedRps: passed.length ? passed[passed.length - 1].achievedRps : null,
    steps,
    spike,
    soak,
  };
  writeFileSync(resolve(OUT, "k6-stress.json"), `${JSON.stringify(stress, null, 2)}\n`);
  console.log(JSON.stringify(stress, null, 1));
}
console.log(JSON.stringify(levels, null, 1));
console.log(JSON.stringify(oversell.map(({ topPgQuery, ...o }) => o)));
