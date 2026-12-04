// Tóm tắt báo cáo JSON của Playwright (PLAYWRIGHT_JSON_OUTPUT_NAME) thành report/data/e2e-summary.json.
// Chạy: node apps/e2e/scripts/summarize-results.mjs <playwright-results.json> [thời gian chạy toàn bộ lệnh, giây]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import os from "node:os";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const report = JSON.parse(readFileSync(resolve(process.argv[2]), "utf8"));
const wallSeconds = process.argv[3] ? Number(process.argv[3]) : null;

const specs = [];
const walk = (suite, file) => {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const last = test.results?.at(-1);
      specs.push({
        project: test.projectName,
        file: spec.file ?? file,
        title: spec.title,
        status: test.status, // expected | unexpected | flaky | skipped
        durationMs: (test.results ?? []).reduce((a, r) => a + (r.duration ?? 0), 0),
        retries: Math.max(0, (test.results?.length ?? 1) - 1),
        error: test.status === "unexpected" ? String(last?.error?.message ?? "").split("\n")[0].slice(0, 300) : undefined,
      });
    }
  }
  for (const child of suite.suites ?? []) walk(child, suite.file ?? file);
};
for (const s of report.suites ?? []) walk(s, s.file);

const count = (xs, st) => xs.filter((x) => x.status === st).length;
const byProject = Object.fromEntries(
  [...new Set(specs.map((s) => s.project))].map((p) => {
    const xs = specs.filter((s) => s.project === p);
    return [p, { total: xs.length, passed: count(xs, "expected"), failed: count(xs, "unexpected"), flaky: count(xs, "flaky"), skipped: count(xs, "skipped") }];
  }),
);
const git = (cmd) => execSync(cmd, { cwd: ROOT }).toString().trim();
const out = {
  generatedAt: new Date().toISOString(),
  commit: git("git rev-parse --short HEAD"),
  branch: git("git rev-parse --abbrev-ref HEAD"),
  dirty: git("git status --porcelain --untracked-files=no") !== "",
  playwright: report.config?.version,
  command: "pnpm e2e (turbo build contract + mock-data, rồi playwright test; webServer tự bật api/shop/admin bản dev)",
  machine: { cpu: os.cpus()[0]?.model.trim(), threads: os.cpus().length, ramGB: Math.round((os.totalmem() / 2 ** 30) * 10) / 10, os: `${os.type()} ${os.release()}` },
  startTime: report.stats?.startTime,
  durationSeconds: report.stats?.duration != null ? Math.round(report.stats.duration / 100) / 10 : null,
  wallSeconds,
  totals: {
    total: specs.length,
    passed: count(specs, "expected"),
    failed: count(specs, "unexpected"),
    flaky: count(specs, "flaky"),
    skipped: count(specs, "skipped"),
  },
  byProject,
  failures: specs.filter((s) => s.status === "unexpected").map(({ project, file, title, error }) => ({ project, file, title, error })),
  tests: specs.map(({ error, ...s }) => s),
};
const target = resolve(ROOT, "report/data/e2e-summary.json");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify({ commit: out.commit, totals: out.totals, durationSeconds: out.durationSeconds, byProject }, null, 1));
