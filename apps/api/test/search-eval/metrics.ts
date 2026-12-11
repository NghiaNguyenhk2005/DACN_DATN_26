import type { EvalQuery } from "./queries";

export interface QueryResult {
  query: EvalQuery;
  returned: string[];
}

export interface QueryScore {
  q: string;
  group: string;
  returned: number;
  /** Trúng trong k đầu / k, với k = min(5, số liên quan). */
  precisionAt5: number;
  recallAt10: number;
  /** nDCG@10 với độ liên quan nhị phân: DCG của 10 kết quả đầu chia DCG lý tưởng. */
  ndcgAt10: number;
  /** 1 / hạng của kết quả liên quan đầu tiên. */
  reciprocalRank: number;
  /** Số liên quan trả về / tổng số trả về (đo nhiễu). */
  precisionAll: number;
}

export function scoreQuery({ query, returned }: QueryResult): QueryScore {
  const rel = new Set(query.relevant);
  const k = Math.min(5, rel.size);
  const hitsAt = (n: number) => returned.slice(0, n).filter((id) => rel.has(id)).length;
  const firstHit = returned.findIndex((id) => rel.has(id));
  const dcg = returned.slice(0, 10).reduce((s, id, i) => s + (rel.has(id) ? 1 / Math.log2(i + 2) : 0), 0);
  const ideal = Array.from({ length: Math.min(10, rel.size) }).reduce<number>((s, _, i) => s + 1 / Math.log2(i + 2), 0);
  return {
    q: query.q,
    group: query.group,
    returned: returned.length,
    precisionAt5: k ? hitsAt(k) / k : 0,
    recallAt10: rel.size ? hitsAt(10) / rel.size : 0,
    ndcgAt10: ideal ? dcg / ideal : 0,
    reciprocalRank: firstHit >= 0 ? 1 / (firstHit + 1) : 0,
    precisionAll: returned.length ? hitsAt(returned.length) / returned.length : 0,
  };
}

export interface Summary {
  queries: number;
  precisionAt5: number;
  recallAt10: number;
  ndcgAt10: number;
  mrr: number;
  precisionAll: number;
  /** Tỷ lệ câu ngoài danh mục trả rỗng. */
  outOfCatalogEmpty: number;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function summarize(scores: QueryScore[], results: QueryResult[]): Summary {
  const inCatalog = scores.filter((_, i) => results[i]!.query.relevant.length > 0);
  const outside = results.filter((r) => r.query.relevant.length === 0);
  return {
    queries: inCatalog.length,
    precisionAt5: mean(inCatalog.map((s) => s.precisionAt5)),
    recallAt10: mean(inCatalog.map((s) => s.recallAt10)),
    ndcgAt10: mean(inCatalog.map((s) => s.ndcgAt10)),
    mrr: mean(inCatalog.map((s) => s.reciprocalRank)),
    precisionAll: mean(inCatalog.map((s) => s.precisionAll)),
    outOfCatalogEmpty: outside.length ? outside.filter((r) => r.returned.length === 0).length / outside.length : 1,
  };
}

const f = (x: number) => x.toFixed(2);

export function renderTable(scores: QueryScore[], summary: Summary): string {
  const rows = scores.map(
    (s) => `| ${s.group} | ${s.q} | ${s.returned} | ${f(s.precisionAt5)} | ${f(s.recallAt10)} | ${f(s.ndcgAt10)} | ${f(s.reciprocalRank)} | ${f(s.precisionAll)} |`,
  );
  return [
    "| Nhóm | Câu | Trả về | P@5 | R@10 | nDCG@10 | RR | P(toàn bộ) |",
    "|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
    `Trung bình ${summary.queries} câu trong danh mục: P@5 ${f(summary.precisionAt5)} · R@10 ${f(summary.recallAt10)} · nDCG@10 ${f(summary.ndcgAt10)} · ` +
      `MRR ${f(summary.mrr)} · P(toàn bộ) ${f(summary.precisionAll)} · ngoài danh mục trả rỗng ${f(summary.outOfCatalogEmpty)}`,
  ].join("\n");
}

/** Các mốc k đo nhiều mốc (mục @k trong báo cáo); @15/@20 chủ yếu để thấy bão hòa với 39 sản phẩm. */
export const K_LEVELS = [1, 3, 5, 10, 15, 20] as const;

export interface AtK {
  /** Trúng trong min(k, |liên quan|) đầu / min(k, |liên quan|); ở k = 5 trùng P@5 cũ. */
  precision: number;
  /** Định nghĩa chuẩn: trúng trong k đầu / k. */
  precisionStrict: number;
  recall: number;
  /** 1 nếu có ít nhất một kết quả liên quan trong k đầu. */
  hitRate: number;
  ndcg: number;
  /** 1 / hạng của kết quả liên quan đầu tiên nếu hạng ≤ k, không thì 0. */
  mrr: number;
  /** Trung bình điều hòa của precisionStrict và recall. */
  f1: number;
  /** Average precision tại k, chia cho min(k, |liên quan|); trung bình trên các câu là MAP@k. */
  map: number;
}

export interface RankedCase {
  relevant: string[];
  returned: string[];
}

export function scoreAtK({ relevant, returned }: RankedCase, k: number): AtK {
  const rel = new Set(relevant);
  const hits = (n: number) => returned.slice(0, n).filter((id) => rel.has(id)).length;
  const capped = Math.min(k, rel.size);
  const firstHit = returned.findIndex((id) => rel.has(id));
  const dcg = returned.slice(0, k).reduce((s, id, i) => s + (rel.has(id) ? 1 / Math.log2(i + 2) : 0), 0);
  const ideal = Array.from({ length: capped }).reduce<number>((s, _, i) => s + 1 / Math.log2(i + 2), 0);
  const p = hits(k) / k;
  const recall = rel.size ? hits(k) / rel.size : 0;
  const precisionSum = returned.slice(0, k).reduce((s, id, i) => s + (rel.has(id) ? hits(i + 1) / (i + 1) : 0), 0);
  return {
    f1: p + recall ? (2 * p * recall) / (p + recall) : 0,
    map: capped ? precisionSum / capped : 0,
    precision: capped ? hits(capped) / capped : 0,
    precisionStrict: p,
    recall,
    hitRate: hits(k) > 0 ? 1 : 0,
    ndcg: ideal ? dcg / ideal : 0,
    mrr: firstHit >= 0 && firstHit < k ? 1 / (firstHit + 1) : 0,
  };
}

export interface AtKSummary {
  /** Số ca có ít nhất một kết quả liên quan (ca ngoài danh mục không tính vào trung bình). */
  cases: number;
  atK: Record<string, AtK>;
  /** MRR không cắt mốc (như số MRR cũ). */
  mrr: number;
  /** Tỷ lệ ca ngoài danh mục trả rỗng; null nếu bộ không có ca ngoài danh mục. */
  outOfCatalogEmpty: number | null;
  outOfCatalogCases: number;
}

export function summarizeAtK(cases: RankedCase[], ks: readonly number[] = K_LEVELS): AtKSummary {
  const inside = cases.filter((c) => c.relevant.length > 0);
  const outside = cases.filter((c) => c.relevant.length === 0);
  const atK: Record<string, AtK> = {};
  for (const k of ks) {
    const scores = inside.map((c) => scoreAtK(c, k));
    const avg = (key: keyof AtK) => mean(scores.map((s) => s[key]));
    atK[String(k)] = {
      precision: avg("precision"),
      precisionStrict: avg("precisionStrict"),
      recall: avg("recall"),
      hitRate: avg("hitRate"),
      ndcg: avg("ndcg"),
      mrr: avg("mrr"),
      f1: avg("f1"),
      map: avg("map"),
    };
  }
  return {
    cases: inside.length,
    atK,
    mrr: mean(inside.map((c) => scoreAtK(c, Number.MAX_SAFE_INTEGER).mrr)),
    outOfCatalogEmpty: outside.length ? outside.filter((c) => c.returned.length === 0).length / outside.length : null,
    outOfCatalogCases: outside.length,
  };
}
