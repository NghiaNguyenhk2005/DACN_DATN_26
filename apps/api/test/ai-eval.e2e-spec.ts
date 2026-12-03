import { HttpEmbeddingProvider, EmbeddingProvider } from "../src/integrations/embedding-provider";
import { ProductEmbeddingIndex } from "../src/modules/catalog/search/product-embedding-index";
import { SemanticSearch } from "../src/modules/catalog/search/semantic-search";
import { VectorSemanticSearch } from "../src/modules/catalog/search/vector-semantic-search";
import { KeywordSearch } from "../src/modules/catalog/search/keyword-search";
import { CONCEPT_WEIGHT, MIN_SIM } from "../src/modules/catalog/search/vector-config";
import { EVAL_QUERIES, EXTENSION_QUERIES, HELDOUT_QUERIES, type EvalQuery } from "./search-eval/queries";
import { K_LEVELS, summarizeAtK, type AtKSummary, type Summary } from "./search-eval/metrics";
import { runQueries } from "./search-eval/runner";
import { SIMILAR_LABELS } from "./similar-eval/labels";
import { runSimilar, similarList, type SimilarMode } from "./similar-eval/runner";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import request from "supertest";
import { createTestApp, type TestApp } from "./support";

// Đo trên dịch vụ AI thật, không chạy trong CI: AI_SERVICE_URL=http://127.0.0.1:8000 AI_SERVICE_TOKEN=... pnpm test -- ai-eval
// Chỉ in số đo (nDCG@10, P@5, R@10, câu ngoài danh mục trả rỗng) theo từng cấu hình để chọn MIN_SIM; ngưỡng đạt kiểm ở spec khác.
const describeReal = process.env.AI_SERVICE_URL ? describe : describe.skip;
const f = (x: number) => x.toFixed(2);
const cell = (a: Summary) => `${f(a.ndcgAt10)} | ${f(a.recallAt10)} | ${f(a.precisionAt5)} | ${f(a.outOfCatalogEmpty)}`;
const row = (name: string, a: Summary, b: Summary, c: Summary) => `| ${name} | ${cell(a)} | ${cell(b)} | ${cell(c)} |`;

// Đo nhiều mốc @k: bộ chính (đã dùng để chỉnh từ điển, tham số) là dev; bộ độc lập + bộ mở rộng là test. Ghi JSON cho báo cáo.
const AT_K_OUT = process.env.AI_EVAL_OUT ?? resolve(__dirname, "../../../report/data/ai-eval-at-k.json");
const SEARCH_MODES = [
  { key: "keyword", label: "Chỉ từ khóa", minSim: 2, conceptWeight: 0, keyword: true },
  { key: "vector", label: "Chỉ vector", minSim: MIN_SIM, conceptWeight: 0, keyword: false },
  { key: "hybrid", label: "Lai RRF (bản chốt)", minSim: MIN_SIM, conceptWeight: CONCEPT_WEIGHT, keyword: true },
] as const;
const SIMILAR_MODES: { key: SimilarMode; label: string }[] = [
  { key: "category", label: "Chỉ cùng danh mục" },
  { key: "vector", label: "Chỉ vector" },
  { key: "hybrid", label: "Vector rồi bù cùng danh mục (bản chốt)" },
];
const SPLITS: Record<"dev" | "test", { sets: Record<string, EvalQuery[]> }> = {
  dev: { sets: { main: EVAL_QUERIES } },
  test: { sets: { heldout: HELDOUT_QUERIES, extension: EXTENSION_QUERIES } },
};
const atKLine = (name: string, s: AtKSummary) =>
  `| ${name} | ${[1, 5, 10, 20].map((k) => `${f(s.atK[k]!.ndcg)}/${f(s.atK[k]!.recall)}/${f(s.atK[k]!.hitRate)}/${f(s.atK[k]!.mrr)}`).join(" | ")} |`;

describeReal("Đo tìm kiếm ngữ nghĩa với BGE-M3 thật", () => {
  let t: TestApp;
  let vector: VectorSemanticSearch;
  jest.setTimeout(600_000);

  beforeAll(async () => {
    const provider = new HttpEmbeddingProvider(process.env.AI_SERVICE_URL ?? "", process.env.AI_SERVICE_TOKEN ?? "", 15_000);
    t = await createTestApp([], (b) => b.overrideProvider(EmbeddingProvider).useValue(provider));
    await t.app.get(ProductEmbeddingIndex).whenBuilt();
    vector = t.app.get(SemanticSearch) as VectorSemanticSearch;
  });
  afterAll(() => t.app.close());

  it("độ trễ của /products?q= (câu mới, chưa có trong bộ nhớ đệm vector)", async () => {
    const queries = [...EVAL_QUERIES, ...HELDOUT_QUERIES, ...EXTENSION_QUERIES].map((x) => x.q);
    const timed = async () => {
      const ms: number[] = [];
      for (const q of queries) {
        const start = performance.now();
        await request(t.http()).get("/api/products").query({ q, limit: 100 }).expect(200);
        ms.push(performance.now() - start);
      }
      return ms.sort((a, b) => a - b);
    };
    const pct = (xs: number[], p: number) => xs[Math.min(xs.length - 1, Math.ceil(p * xs.length) - 1)] ?? 0;
    const cold = await timed();
    const warm = await timed();
    console.log(
      `Độ trễ /products?q= (${queries.length} câu): lần đầu p50 ${pct(cold, 0.5).toFixed(0)} ms, p95 ${pct(cold, 0.95).toFixed(0)} ms, max ${pct(cold, 1).toFixed(0)} ms; ` +
        `lần hai (đã có bộ nhớ đệm) p50 ${pct(warm, 0.5).toFixed(0)} ms, p95 ${pct(warm, 0.95).toFixed(0)} ms`,
    );
  });

  it("sản phẩm tương tự: Precision@5 và độ phủ", async () => {
    const r = await runSimilar(t);
    console.log(
      `Sản phẩm tương tự (${r.summary.products} sản phẩm): P@5 ${f(r.summary.precisionAt5)}, đủ 5 gợi ý ${f(r.summary.fullLists)}, còn hàng ${f(r.summary.inStock)}`,
    );
  });

  it("so các cấu hình", async () => {
    expect(t.app.get(ProductEmbeddingIndex).size).toBe(39);
    const lines = [
      "| Cấu hình | chính nDCG | R@10 | P@5 | ngoài DM rỗng | độc lập nDCG | R@10 | P@5 | ngoài DM rỗng | mở rộng nDCG | R@10 | P@5 | ngoài DM rỗng |",
      "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    ];
    const configs: { name: string; minSim: number; conceptWeight: number }[] = [
      { name: "chỉ từ khóa (vector tắt)", minSim: 2, conceptWeight: 0 },
      { name: "từ khóa + từ điển khái niệm", minSim: 2, conceptWeight: 1 },
      ...[0.4, 0.45, 0.5, 0.55].flatMap((minSim) => [
        { name: `vector minSim=${minSim}`, minSim, conceptWeight: 0 },
        { name: `vector minSim=${minSim} + khái niệm 0,5`, minSim, conceptWeight: 0.5 },
      ]),
    ];
    for (const c of configs) {
      vector.minSim = c.minSim;
      vector.conceptWeight = c.conceptWeight;
      const main = await runQueries(t, EVAL_QUERIES);
      const held = await runQueries(t, HELDOUT_QUERIES);
      const ext = await runQueries(t, EXTENSION_QUERIES);
      lines.push(row(c.name, main.summary, held.summary, ext.summary));
    }
    console.log(lines.join("\n"));
  });

  it("nhiều mốc @k theo ba chế độ, tách dev/test; ghi JSON", async () => {
    const health = (await (await fetch(new URL("/health", process.env.AI_SERVICE_URL))).json()) as { model: string; dim: number; status: string };
    const keyword = t.app.get(KeywordSearch);
    const search: Record<string, Record<string, unknown>> = { dev: {}, test: {} };
    const bySet: Record<string, Record<string, AtKSummary>> = {};
    const lines = ["| Tập | Chế độ | @1 nDCG/R/Hit/MRR | @5 | @10 | @20 |", "|---|---|---|---|---|---|"];
    try {
      for (const mode of SEARCH_MODES) {
        vector.minSim = mode.minSim;
        vector.conceptWeight = mode.conceptWeight;
        const spy = mode.keyword ? null : jest.spyOn(keyword, "rank").mockResolvedValue([]);
        for (const [split, { sets }] of Object.entries(SPLITS)) {
          const all: { relevant: string[]; returned: string[] }[] = [];
          for (const [setName, queries] of Object.entries(sets)) {
            const { results } = await runQueries(t, queries);
            const cases = results.map((r) => ({ relevant: r.query.relevant, returned: r.returned }));
            (bySet[setName] ??= {})[mode.key] = summarizeAtK(cases);
            all.push(...cases);
          }
          const summary = summarizeAtK(all);
          search[split]![mode.key] = summary;
          lines.push(atKLine(`${split} | ${mode.label}`, summary));
        }
        spy?.mockRestore();
      }
    } finally {
      vector.minSim = MIN_SIM;
      vector.conceptWeight = CONCEPT_WEIGHT;
    }

    const maxK = Math.max(...K_LEVELS);
    for (const id of Object.keys(SIMILAR_LABELS)) {
      const res = await request(t.http()).get(`/api/products/${id}`).expect(200);
      expect(await similarList(t, id, "hybrid", 5)).toEqual((res.body.similar as { id: string }[]).map((x) => x.id));
    }
    const similar: Record<string, AtKSummary & { meanListLength: number }> = {};
    for (const mode of SIMILAR_MODES) {
      const cases = await Promise.all(
        Object.entries(SIMILAR_LABELS).map(async ([id, relevant]) => ({ relevant, returned: await similarList(t, id, mode.key, maxK) })),
      );
      similar[mode.key] = { ...summarizeAtK(cases), meanListLength: cases.reduce((a, c) => a + c.returned.length, 0) / cases.length };
      lines.push(atKLine(`tương tự | ${mode.label}`, similar[mode.key]!));
    }
    console.log(lines.join("\n"));

    const count = (qs: EvalQuery[]) => ({ queries: qs.length, inCatalog: qs.filter((q) => q.relevant.length).length, outOfCatalog: qs.filter((q) => !q.relevant.length).length });
    const out = {
      generatedAt: new Date().toISOString(),
      embedder: { service: "apps/ai", model: health.model, dim: health.dim },
      corpus: { products: t.app.get(ProductEmbeddingIndex).size },
      kLevels: K_LEVELS,
      split: {
        rule: "dev = bộ chính EVAL_QUERIES (đã dùng để chỉnh từ điển và tham số); test = HELDOUT_QUERIES + EXTENSION_QUERIES (viết/gán nhãn trước, không dùng để chỉnh)",
        dev: { sets: ["EVAL_QUERIES"], ...count(EVAL_QUERIES) },
        test: { sets: ["HELDOUT_QUERIES", "EXTENSION_QUERIES"], ...count([...HELDOUT_QUERIES, ...EXTENSION_QUERIES]) },
      },
      definitions: {
        precision: "trúng trong min(k,|R|) đầu / min(k,|R|) (ở k=5 trùng P@5 cũ)",
        precisionStrict: "trúng trong k đầu / k",
        recall: "trúng trong k đầu / |R|",
        hitRate: "1 nếu có ≥1 kết quả liên quan trong k đầu",
        ndcg: "DCG@k nhị phân / IDCG@k với min(k,|R|) kết quả lý tưởng",
        mrr: "MRR@k: 1/hạng kết quả liên quan đầu tiên nếu hạng ≤ k, không thì 0; trường mrr ngoài atK là MRR không cắt",
        averaging: "trung bình trên các câu/sản phẩm có |R| > 0; câu ngoài danh mục chỉ tính outOfCatalogEmpty",
      },
      modes: {
        search: Object.fromEntries(SEARCH_MODES.map((m) => [m.key, { label: m.label, minSim: m.minSim > 1 ? null : m.minSim, conceptWeight: m.conceptWeight, keyword: m.keyword }])),
        similar: Object.fromEntries(SIMILAR_MODES.map((m) => [m.key, { label: m.label }])),
      },
      search,
      searchBySet: bySet,
      similar: { products: Object.keys(SIMILAR_LABELS).length, apiLimit: 5, evalLimit: maxK, modes: similar },
    };
    if (!/bge-m3/i.test(health.model) || health.status !== "ok") {
      console.warn(`Dịch vụ AI không phải BGE-M3 thật (${health.model}, ${health.status}): không ghi ${AT_K_OUT}`);
      return;
    }
    mkdirSync(dirname(AT_K_OUT), { recursive: true });
    writeFileSync(AT_K_OUT, `${JSON.stringify(out, (_, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Number(v.toFixed(4)) : v), 2)}\n`);
  });
});
