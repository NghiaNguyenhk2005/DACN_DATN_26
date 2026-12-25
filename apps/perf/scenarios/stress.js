// Stress test: giữ một mức request/giây cố định (open model, không think time) để tìm max throughput.
// Chạy: k6 run -e RATE=400 -e DURATION=30s apps/perf/scenarios/stress.js ; tools/run-stress.sh tăng RATE theo bậc.
import http from "k6/http";
import { check } from "k6";
import { BASE } from "../lib/common.js";

const RATE = Number(__ENV.RATE || 100);
const QUERIES = ["dâu", "cà chua", "rau", "nấm", "chè", "cà phê", "khoai tây", "bơ"];
const TRACE_CODES = ["TRC-DTDL-2610-01", "TRC-DTMD-2610-18", "TRC-CCCR-2610-03"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const options = {
  scenarios: {
    stress: {
      executor: "constant-arrival-rate",
      rate: RATE,
      timeUnit: "1s",
      duration: __ENV.DURATION || "30s",
      preAllocatedVUs: Math.min(RATE, 400),
      maxVUs: 1500,
    },
  },
  summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "p(99)", "max"],
};

export function setup() {
  return http.get(`${BASE}/products?limit=100`).json("items").map((p) => p.id);
}

// Tỉ lệ request: 40% search, 25% list, 25% detail, 10% trace.
export default function (ids) {
  const roll = Math.random();
  let res;
  if (roll < 0.4) res = http.get(`${BASE}/products?q=${encodeURIComponent(pick(QUERIES))}&limit=20`, { tags: { name: "products_search" }, headers: { "X-Search-Log": "off" } });
  else if (roll < 0.65) res = http.get(`${BASE}/products?limit=20`, { tags: { name: "products_list" } });
  else if (roll < 0.9) res = http.get(`${BASE}/products/${pick(ids)}`, { tags: { name: "products_detail" } });
  else res = http.get(`${BASE}/public/trace/${pick(TRACE_CODES)}`, { tags: { name: "trace" } });
  check(res, { "status 200": (r) => r.status === 200 });
}
