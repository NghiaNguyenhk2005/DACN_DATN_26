import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { HttpEmbeddingProvider, EmbeddingProvider } from "../src/integrations/embedding-provider";
import { ProductRepository, type ProductRecord } from "../src/modules/catalog/product.repository";
import { ProductEmbeddingIndex } from "../src/modules/catalog/search/product-embedding-index";
import { summarizeAtK, type RankedCase } from "./search-eval/metrics";
import { EXTENDED_LABELS, EXTENDED_PRODUCTS } from "./similar-eval/extended";
import { SIMILAR_LABELS } from "./similar-eval/labels";
import { similarList, type SimilarMode } from "./similar-eval/runner";
import { createTestApp, type TestApp } from "./support";

const ids = Object.keys(EXTENDED_LABELS);
const added = new Set(EXTENDED_PRODUCTS.map((p) => p.id));

describe("Nhãn tập đo mở rộng của sản phẩm tương tự", () => {
  it("đủ 50 sản phẩm trở lên, sản phẩm nào cũng có nhãn, nhãn mới hai chiều, nhãn cũ giữ nguyên", () => {
    expect(ids.length).toBeGreaterThanOrEqual(50);
    for (const p of EXTENDED_PRODUCTS) expect(EXTENDED_LABELS[p.id]?.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(EXTENDED_LABELS[id]).not.toContain(id);
      for (const other of EXTENDED_LABELS[id]!) {
        expect(ids).toContain(other);
        if (added.has(id) || added.has(other)) expect(EXTENDED_LABELS[other]).toContain(id);
      }
    }
    for (const [id, old] of Object.entries(SIMILAR_LABELS)) expect(EXTENDED_LABELS[id]!.filter((x) => !added.has(x)).sort()).toEqual([...old].sort());
  });
});

// Đo trên dịch vụ AI thật, không chạy trong CI: AI_SERVICE_URL=... AI_SERVICE_TOKEN=... AI_EVAL_EXT_OUT=<tệp json> pnpm test -- similar-extended
const describeReal = process.env.AI_SERVICE_URL ? describe : describe.skip;

describeReal("Đo sản phẩm tương tự trên tập mở rộng với BGE-M3", () => {
  let t: TestApp;
  jest.setTimeout(900_000);

  beforeAll(async () => {
    const http = new HttpEmbeddingProvider(process.env.AI_SERVICE_URL ?? "", process.env.AI_SERVICE_TOKEN ?? "", 60_000);
    t = await createTestApp([], (b) => b.overrideProvider(EmbeddingProvider).useValue(http));
    (t.app.get(ProductRepository) as unknown as { products: ProductRecord[] }).products.push(...EXTENDED_PRODUCTS);
    const index = t.app.get(ProductEmbeddingIndex);
    await index.whenBuilt();
    await index.build();
  });
  afterAll(() => t.app.close());

  it("Precision@5 theo ba chế độ", async () => {
    expect(t.app.get(ProductEmbeddingIndex).size).toBe(ids.length);
    const report: Record<string, unknown> = {};
    for (const mode of ["category", "vector", "hybrid"] as SimilarMode[]) {
      const cases = new Map<string, RankedCase>();
      for (const id of ids) cases.set(id, { relevant: EXTENDED_LABELS[id]!, returned: await similarList(t, id, mode, 5) });
      const pick = (keep: (id: string) => boolean) => summarizeAtK([...cases].filter(([id]) => keep(id)).map(([, c]) => c)).atK["5"]!;
      const all = pick(() => true);
      report[mode] = { all, original39: pick((id) => !added.has(id)), added14: pick((id) => added.has(id)), lists: Object.fromEntries([...cases].map(([id, c]) => [id, c.returned])) };
      console.log(`${mode}: ${ids.length} sản phẩm, P@5 ${all.precision.toFixed(3)}, P@5 chặt ${all.precisionStrict.toFixed(3)}, nDCG@5 ${all.ndcg.toFixed(3)}, Hit@5 ${all.hitRate.toFixed(3)}`);
    }
    const out = process.env.AI_EVAL_EXT_OUT;
    if (out) {
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, `${JSON.stringify({ generatedAt: new Date().toISOString(), products: ids.length, labels: "AI soạn, thành viên nhóm đã duyệt", modes: report }, null, 2)}\n`);
    }
  });
});
