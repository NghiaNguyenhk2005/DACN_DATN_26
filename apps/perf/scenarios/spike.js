// Spike test: 20 VU -> tăng đột ngột 300 VU trong 5 s, giữ 30 s, rồi về 20 VU để xem hệ thống có hồi phục không.
// Chạy: k6 run apps/perf/scenarios/spike.js
import http from "k6/http";
import { check, sleep } from "k6";
import exec from "k6/execution";
import { Rate, Trend } from "k6/metrics";
import { BASE } from "../lib/common.js";

const PEAK = Number(__ENV.PEAK || 300);
const QUERIES = ["dâu", "cà chua", "rau", "nấm", "chè", "cà phê", "khoai tây", "bơ"];
const phases = ["before", "spike", "after"];
const latency = Object.fromEntries(phases.map((p) => [p, new Trend(`latency_${p}`, true)]));
const errors = Object.fromEntries(phases.map((p) => [p, new Rate(`errors_${p}`)]));

export const options = {
  stages: [
    { duration: "10s", target: 20 },
    { duration: "30s", target: 20 },
    { duration: "5s", target: PEAK },
    { duration: "30s", target: PEAK },
    { duration: "5s", target: 20 },
    { duration: "40s", target: 20 },
  ],
  summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "p(99)", "max"],
};

// Mốc giây: trước đỉnh < 40, đỉnh 40-75, sau đỉnh > 85 (bỏ 10 s chuyển tiếp).
function phase() {
  const t = exec.instance.currentTestRunDuration / 1000;
  if (t < 40) return "before";
  if (t < 75) return "spike";
  return t > 85 ? "after" : null;
}

export default function () {
  const q = QUERIES[Math.floor(Math.random() * QUERIES.length)];
  const p = phase();
  const res = http.get(`${BASE}/products?q=${encodeURIComponent(q)}&limit=20`, { headers: { "X-Search-Log": "off" } });
  check(res, { "status 200": (r) => r.status === 200 });
  if (p) {
    latency[p].add(res.timings.duration);
    errors[p].add(res.status !== 200);
  }
  sleep(1);
}
