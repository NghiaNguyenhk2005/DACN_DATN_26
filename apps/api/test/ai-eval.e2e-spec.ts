import { HttpEmbeddingProvider, EmbeddingProvider } from "../src/integrations/embedding-provider";
import { ProductEmbeddingIndex } from "../src/modules/catalog/search/product-embedding-index";
import { SemanticSearch } from "../src/modules/catalog/search/semantic-search";
import { VectorSemanticSearch } from "../src/modules/catalog/search/vector-semantic-search";
import { KeywordSearch } from "../src/modules/catalog/search/keyword-search";
import { CONCEPT_WEIGHT, MIN_SIM, MIN_SIM_SIMILAR } from "../src/modules/catalog/search/vector-config";
import { EVAL_QUERIES, EXTENSION_QUERIES, HELDOUT_QUERIES, type EvalQuery } from "./search-eval/queries";
import { K_LEVELS, summarizeAtK, type AtKSummary, type RankedCase, type Summary } from "./search-eval/metrics";
import { runQueries } from "./search-eval/runner";
import { SIMILAR_LABELS } from "./similar-eval/labels";
import { runSimilar, similarList, type SimilarMode } from "./similar-eval/runner";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
interface SearchMode {
  key: string;
  label: string;
  minSim: number;
  conceptWeight: number;
  keyword: boolean;
}
const SEARCH_MODES: SearchMode[] = [
  { key: "keyword", label: "Chỉ từ khóa", minSim: 2, conceptWeight: 0, keyword: true },
  { key: "vector", label: "Chỉ vector", minSim: MIN_SIM, conceptWeight: 0, keyword: false },
  { key: "hybrid", label: "Lai RRF (bản chốt)", minSim: MIN_SIM, conceptWeight: CONCEPT_WEIGHT, keyword: true },
];
const SIMILAR_MODES: { key: SimilarMode; label: string }[] = [
  { key: "category", label: "Chỉ cùng danh mục" },
  { key: "vector", label: "Chỉ vector" },
  { key: "hybrid", label: "Vector rồi bù cùng danh mục (bản chốt)" },
];
const SPLITS: Record<string, EvalQuery[][]> = {
  dev: [EVAL_QUERIES],
  test: [HELDOUT_QUERIES, EXTENSION_QUERIES],
  heldout: [HELDOUT_QUERIES],
  extension: [EXTENSION_QUERIES],
};
const DEFINITIONS = {
  precision: "trúng trong min(k,|R|) đầu / min(k,|R|) (ở k=5 trùng P@5 cũ)",
  precisionStrict: "trúng trong k đầu / k",
  recall: "trúng trong k đầu / |R|",
  hitRate: "1 nếu có ≥1 kết quả liên quan trong k đầu",
  ndcg: "DCG@k nhị phân / IDCG@k với min(k,|R|) kết quả lý tưởng",
  mrr: "MRR@k: 1/hạng kết quả liên quan đầu tiên nếu hạng ≤ k, không thì 0; trường mrr ngoài atK là MRR không cắt",
  f1: "F1@k = 2·P·R/(P+R) với P là precisionStrict",
  map: "MAP@k: trung bình average precision tại k, chia cho min(k,|R|)",
  averaging: "trung bình trên các câu/sản phẩm có |R| > 0; câu ngoài danh mục chỉ tính outOfCatalogEmpty",
};
// Multilingual-E5 cần tiền tố theo model card: câu tìm "query: ", văn bản sản phẩm "passage: ".
const E5_QUERY_PREFIX = "query: ";
const E5_PASSAGE_PREFIX = "passage: ";
class PrefixedEmbeddingProvider extends EmbeddingProvider {
  constructor(
    private readonly inner: EmbeddingProvider,
    public prefix: string,
  ) {
    super();
  }
  embed(texts: string[]): Promise<Float32Array[]> {
    return this.inner.embed(texts.map((x) => this.prefix + x));
  }
}
const atKLine = (name: string, s: AtKSummary) =>
  `| ${name} | ${[1, 5, 10, 20].map((k) => `${f(s.atK[k]!.ndcg)}/${f(s.atK[k]!.recall)}/${f(s.atK[k]!.hitRate)}/${f(s.atK[k]!.mrr)}`).join(" | ")} |`;

describeReal("Đo tìm kiếm ngữ nghĩa với mô hình nhúng thật (BGE-M3; đối chứng Multilingual-E5)", () => {
  let t: TestApp;
  let vector: VectorSemanticSearch;
  let health: { model: string; dim: number; status: string };
  let isE5 = false;
  jest.setTimeout(1_800_000);

  beforeAll(async () => {
    health = (await (await fetch(new URL("/health", process.env.AI_SERVICE_URL))).json()) as typeof health;
    isE5 = /e5/i.test(health.model);
    const http = new HttpEmbeddingProvider(process.env.AI_SERVICE_URL ?? "", process.env.AI_SERVICE_TOKEN ?? "", 30_000);
    const provider = isE5 ? new PrefixedEmbeddingProvider(http, E5_PASSAGE_PREFIX) : http;
    t = await createTestApp([], (b) => b.overrideProvider(EmbeddingProvider).useValue(provider));
    await t.app.get(ProductEmbeddingIndex).whenBuilt();
    if (provider instanceof PrefixedEmbeddingProvider) provider.prefix = E5_QUERY_PREFIX;
    vector = t.app.get(SemanticSearch) as VectorSemanticSearch;
  });
  afterAll(() => t.app.close());

  it("độ trễ của /products?q= (câu mới, chưa có trong bộ nhớ đệm vector)", async () => {
    const queries = [...EVAL_QUERIES, ...HELDOUT_QUERIES, ...EXTENSION_QUERIES].map((x) => x.q);
    const timed = async () => {
      const ms: number[] = [];
      for (const q of queries) {
        const start = performance.now();
        await request(t.http()).get("/api/products").set("X-Search-Log", "off").query({ q, limit: 100 }).expect(200);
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

  /** Mỗi chế độ × mỗi tập (dev, test, và hai nhóm con của test) → số đo @k. */
  async function measureSearch(modes: readonly SearchMode[], splits: Record<string, EvalQuery[][]> = SPLITS) {
    const keyword = t.app.get(KeywordSearch);
    const out: Record<string, Record<string, AtKSummary>> = {};
    try {
      for (const mode of modes) {
        vector.minSim = mode.minSim;
        vector.conceptWeight = mode.conceptWeight;
        const spy = mode.keyword ? null : jest.spyOn(keyword, "rank").mockResolvedValue([]);
        for (const [split, sets] of Object.entries(splits)) {
          const cases: RankedCase[] = [];
          for (const queries of sets) {
            const { results } = await runQueries(t, queries);
            cases.push(...results.map((r) => ({ relevant: r.query.relevant, returned: r.returned })));
          }
          (out[split] ??= {})[mode.key] = summarizeAtK(cases);
        }
        spy?.mockRestore();
      }
    } finally {
      vector.minSim = MIN_SIM;
      vector.conceptWeight = CONCEPT_WEIGHT;
    }
    return out;
  }

  async function measureSimilar(modes: { key: SimilarMode; label: string }[]) {
    const maxK = Math.max(...K_LEVELS);
    for (const id of Object.keys(SIMILAR_LABELS)) {
      const res = await request(t.http()).get(`/api/products/${id}`).expect(200);
      expect(await similarList(t, id, "hybrid", 5)).toEqual((res.body.similar as { id: string }[]).map((x) => x.id));
    }
    const out: Record<string, AtKSummary & { meanListLength: number }> = {};
    for (const mode of modes) {
      const cases = await Promise.all(
        Object.entries(SIMILAR_LABELS).map(async ([id, relevant]) => ({ relevant, returned: await similarList(t, id, mode.key, maxK) })),
      );
      out[mode.key] = { ...summarizeAtK(cases), meanListLength: cases.reduce((a, c) => a + c.returned.length, 0) / cases.length };
    }
    return out;
  }

  const printTable = (title: string, search: Record<string, Record<string, AtKSummary>>, similar: Record<string, AtKSummary>) => {
    const lines = [title, "| Tập | Chế độ | @1 nDCG/R/Hit/MRR | @5 | @10 | @20 |", "|---|---|---|---|---|---|"];
    for (const [split, modes] of Object.entries(search)) for (const [mode, s] of Object.entries(modes)) lines.push(atKLine(`${split} | ${mode}`, s));
    for (const [mode, s] of Object.entries(similar)) lines.push(atKLine(`tương tự | ${mode}`, s));
    console.log(lines.join("\n"));
  };

  const readOut = (): Record<string, unknown> => (existsSync(AT_K_OUT) ? (JSON.parse(readFileSync(AT_K_OUT, "utf8")) as Record<string, unknown>) : {});
  const writeOut = (data: Record<string, unknown>) => {
    mkdirSync(dirname(AT_K_OUT), { recursive: true });
    writeFileSync(AT_K_OUT, `${JSON.stringify(data, (_, v: unknown) => (typeof v === "number" && !Number.isInteger(v) ? Number(v.toFixed(4)) : v), 2)}\n`);
  };
  const count = (qs: EvalQuery[]) => ({ queries: qs.length, inCatalog: qs.filter((q) => q.relevant.length).length, outOfCatalog: qs.filter((q) => !q.relevant.length).length });

  it("nhiều mốc @k theo ba chế độ, tách dev/test; ghi JSON", async () => {
    if (health.status !== "ok" || !/bge-m3/i.test(health.model)) return; // mô hình đối chứng đo ở it bên dưới
    const search = await measureSearch(SEARCH_MODES);
    const similar = await measureSimilar(SIMILAR_MODES);
    printTable(`BGE-M3 (${health.model})`, search, similar);
    const previous = readOut();
    writeOut({
      generatedAt: new Date().toISOString(),
      embedder: { service: "apps/ai", model: health.model, dim: health.dim },
      corpus: { products: t.app.get(ProductEmbeddingIndex).size },
      kLevels: K_LEVELS,
      split: {
        rule: "dev = bộ chính EVAL_QUERIES (đã dùng để chỉnh từ điển và tham số); test = HELDOUT_QUERIES + EXTENSION_QUERIES (viết/gán nhãn trước, không dùng để chỉnh). " +
          "Ngưỡng MIN_SIM 0,45 chọn khi đã xem cả ba bộ nên chỉ heldout là tập chưa nhìn thấy hoàn toàn; báo riêng heldout và extension.",
        dev: { sets: ["EVAL_QUERIES"], ...count(EVAL_QUERIES) },
        test: { sets: ["HELDOUT_QUERIES", "EXTENSION_QUERIES"], ...count([...HELDOUT_QUERIES, ...EXTENSION_QUERIES]) },
        heldout: { sets: ["HELDOUT_QUERIES"], ...count(HELDOUT_QUERIES) },
        extension: { sets: ["EXTENSION_QUERIES"], ...count(EXTENSION_QUERIES) },
      },
      definitions: DEFINITIONS,
      modes: {
        search: Object.fromEntries(SEARCH_MODES.map((m) => [m.key, { label: m.label, minSim: m.minSim > 1 ? null : m.minSim, conceptWeight: m.conceptWeight, keyword: m.keyword }])),
        similar: Object.fromEntries(SIMILAR_MODES.map((m) => [m.key, { label: m.label }])),
      },
      search,
      similar: { products: Object.keys(SIMILAR_LABELS).length, apiLimit: 5, evalLimit: Math.max(...K_LEVELS), minSimSimilar: MIN_SIM_SIMILAR, modes: similar },
      ...(previous.e5 ? { e5: previous.e5 } : {}),
    });
  });

  it("mô hình đối chứng Multilingual-E5: ngưỡng hiện tại và ngưỡng chỉnh trên dev; ghi khóa e5", async () => {
    if (health.status !== "ok" || !isE5) return;
    // Quét ngưỡng trên dev, cùng tiêu chí đã chọn 0,45 cho BGE-M3: chặn câu ngoài danh mục không kém bản không vector (lai trả rỗng
    // mọi câu ngoài danh mục của dev) mà giữ phần vector nhiều nhất (nDCG@10 chỉ vector cao nhất; hòa lấy ngưỡng nhỏ hơn).
    const sweep: { minSim: number; hybridNdcg10: number; hybridRecall10: number; hybridOutOfCatalogEmpty: number; vectorNdcg10: number; vectorOutOfCatalogEmpty: number }[] = [];
    for (let i = 0; i <= 50; i++) {
      const minSim = Math.round((0.45 + i * 0.01) * 100) / 100;
      const r = await measureSearch(
        [
          { key: "vector", label: "", minSim, conceptWeight: 0, keyword: false },
          { key: "hybrid", label: "", minSim, conceptWeight: CONCEPT_WEIGHT, keyword: true },
        ],
        { dev: [EVAL_QUERIES] },
      );
      const h = r.dev!.hybrid!;
      const v = r.dev!.vector!;
      sweep.push({ minSim, hybridNdcg10: h.atK["10"]!.ndcg, hybridRecall10: h.atK["10"]!.recall, hybridOutOfCatalogEmpty: h.outOfCatalogEmpty ?? 1, vectorNdcg10: v.atK["10"]!.ndcg, vectorOutOfCatalogEmpty: v.outOfCatalogEmpty ?? 1 });
    }
    const eligible = sweep.filter((s) => s.hybridOutOfCatalogEmpty === 1);
    const pool = eligible.length ? eligible : sweep;
    const tuned = pool.reduce((best, s) => (s.vectorNdcg10 > best.vectorNdcg10 + 1e-9 ? s : best));
    const modesAt = (minSim: number, suffix: string): SearchMode[] => [
      { key: `vector@${suffix}`, label: `Chỉ vector E5 (ngưỡng ${minSim})`, minSim, conceptWeight: 0, keyword: false },
      { key: `hybrid@${suffix}`, label: `Lai RRF E5 (ngưỡng ${minSim})`, minSim, conceptWeight: CONCEPT_WEIGHT, keyword: true },
    ];
    const modes = [...modesAt(MIN_SIM, "current"), ...modesAt(tuned.minSim, "tuned")];
    const search = await measureSearch(modes);
    const similar = await measureSimilar(SIMILAR_MODES.filter((m) => m.key !== "category"));
    printTable(`E5 (${health.model}), ngưỡng chỉnh ${tuned.minSim}`, search, similar);
    const previous = readOut();
    writeOut({
      ...previous,
      e5: {
        generatedAt: new Date().toISOString(),
        embedder: { service: "apps/ai (AI_MODEL_NAME)", model: health.model, dim: health.dim },
        prefixes: { query: E5_QUERY_PREFIX, passage: E5_PASSAGE_PREFIX, note: "theo model card E5; API thêm tiền tố trong bộ đo, dịch vụ apps/ai nhúng nguyên văn" },
        thresholds: {
          current: MIN_SIM,
          tuned: tuned.minSim,
          rule: "chỉnh trên dev (EVAL_QUERIES), không nhìn test, cùng tiêu chí chọn 0,45 cho BGE-M3: trong các ngưỡng mà chế độ lai vẫn trả rỗng mọi câu ngoài danh mục của dev, lấy ngưỡng có nDCG@10 chỉ vector cao nhất (hòa lấy ngưỡng nhỏ hơn). Không chọn theo nDCG lai vì ngưỡng cao tắt hẳn vector, lai suy về từ khóa + từ điển đã chỉnh trên dev.",
          eligibleFound: eligible.length > 0,
          sweepDev: sweep,
        },
        keywordReused: "chế độ chỉ từ khóa không phụ thuộc mô hình nhúng: dùng lại search.*.keyword",
        modes: Object.fromEntries(modes.map((m) => [m.key, { label: m.label, minSim: m.minSim, conceptWeight: m.conceptWeight, keyword: m.keyword }])),
        search,
        similar: { minSimSimilar: MIN_SIM_SIMILAR, modes: similar },
      },
    });
  });
});
