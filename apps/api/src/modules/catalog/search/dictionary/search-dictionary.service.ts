import { HttpStatus, Inject, Injectable, Logger, Optional, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { Clock } from "../../../../core/clock";
import { ProblemException } from "../../../../core/problem";
import { addDays, vnClock } from "../../../../core/vn-time";
import { EmbeddingProvider } from "../../../../integrations/embedding-provider";
import { ProductRepository } from "../../product.repository";
import { ProductEmbeddingIndex } from "../product-embedding-index";
import { staticConceptKeys } from "../semantic-search";
import { tokenize } from "../text-match";
import { DICTIONARY_RULES as RULES } from "./dictionary-config";
import { conceptKey, LearnedConcepts } from "./learned-concepts";
import { SearchDictionaryRepository, type QueryLog, type SearchConcept } from "./search-dictionary.repository";

type RunResult = Schema<"SearchDictionaryRun">;
type State = Schema<"SearchDictionaryState">;
type RejectReason = "duplicate_key" | "blocked_term" | "too_few_repeats" | "below_similarity" | "daily_quota";

const DAY_MS = 24 * 3600 * 1000;
const MAX_QUERY_LENGTH = 100;
/** Email hoặc dãy số dài (điện thoại, tài khoản): không ghi để nhật ký không chứa thông tin cá nhân. */
const PERSONAL = /@|\d(?:[ .-]?\d){6,}/;

interface Candidate {
  query: string;
  count: number;
}

const daysBefore = (at: Date, days: number) => new Date(at.getTime() - days * DAY_MS);
const vnDate = (at: Date | string) => vnClock(new Date(at)).date;

/** Gom nhật ký theo khóa; giữ câu lặp lại mà lượt gần nhất vẫn ít kết quả. Câu đại diện ưu tiên bản có dấu. */
function candidatesOf(logs: QueryLog[]): Candidate[] {
  const groups = new Map<string, QueryLog[]>();
  for (const log of logs) {
    const key = conceptKey(log.query);
    groups.set(key, [...(groups.get(key) ?? []), log]);
  }
  const out: Candidate[] = [];
  for (const [key, group] of groups) {
    const latest = group.reduce((a, b) => (b.searchedAt >= a.searchedAt ? b : a));
    if (group.length < RULES.candidateRepeats || latest.resultCount > RULES.lowResultMax) continue;
    out.push({ query: group.find((l) => l.query !== key)?.query ?? latest.query, count: group.length });
  }
  return out.sort((a, b) => b.count - a.count);
}

function containsPhrase(key: string, phrase: string): boolean {
  return phrase !== "" && ` ${key} `.includes(` ${phrase} `);
}

/** Danh mục chiếm đa số trong các láng giềng; hòa thì lấy danh mục của láng giềng gần hơn. */
function majority(categories: string[]): string | undefined {
  const count = new Map<string, number>();
  for (const c of categories) count.set(c, (count.get(c) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Từ điển tìm kiếm tự bổ sung (FR12.4): ghi nhật ký ẩn danh, đề xuất và tự áp dụng khái niệm, cảnh báo. */
@Injectable()
export class SearchDictionaryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SearchDictionaryService.name);
  private timer: NodeJS.Timeout | undefined;
  private running: Promise<RunResult> | null = null;

  constructor(
    private readonly repo: SearchDictionaryRepository,
    private readonly learned: LearnedConcepts,
    private readonly index: ProductEmbeddingIndex,
    private readonly products: ProductRepository,
    private readonly clock: Clock,
    @Optional() @Inject(EmbeddingProvider) private readonly embedder: EmbeddingProvider | null,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(
      () => void this.run().catch((e: unknown) => this.logger.warn(`Vòng đề xuất lỗi: ${e instanceof Error ? e.message : String(e)}`)),
      RULES.runIntervalMs,
    );
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  /** Ghi một lượt tìm; không bao giờ ném lỗi để không ảnh hưởng tìm kiếm. */
  async recordSearch(raw: string, resultCount: number): Promise<void> {
    try {
      if (PERSONAL.test(raw) || !(await this.learned.enabled())) return;
      const query = tokenize(raw)
        .map((t) => t.raw)
        .join(" ");
      if (!query || query.length > MAX_QUERY_LENGTH) return;
      await this.repo.addLog({ query, resultCount, searchedAt: this.clock.now() });
    } catch (error) {
      this.logger.warn(`Chưa ghi được nhật ký tìm kiếm: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** Chạy một vòng đề xuất; gọi trùng lúc thì dùng chung vòng đang chạy. */
  run(): Promise<RunResult> {
    this.running ??= this.propose().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async propose(): Promise<RunResult> {
    const config = await this.repo.getConfig();
    if (!config.enabled) return { ran: false, applied: 0, rejected: 0 };
    const now = this.clock.now();
    await this.repo.purgeLogsBefore(daysBefore(now, RULES.logRetentionDays));
    const logs = await this.repo.logsSince(daysBefore(now, RULES.windowDays + 1));
    await this.checkEmptySpike(logs, now);

    const candidates = candidatesOf(logs.filter((l) => l.searchedAt >= daysBefore(now, RULES.windowDays)));
    if (!candidates.length) return { ran: true, applied: 0, rejected: 0 };

    let vectors: Float32Array[];
    try {
      if (!this.embedder) throw new Error("chưa cấu hình dịch vụ AI");
      await this.index.whenBuilt();
      if (!this.index.ready) throw new Error("chỉ mục vector chưa dựng được");
      vectors = await this.embedder.embed(candidates.map((c) => c.query));
    } catch (error) {
      this.logger.warn(`Không đề xuất được: ${error instanceof Error ? error.message : String(error)}`);
      await this.repo.raiseAlert("ai_unavailable", candidates.length, 0, now);
      return { ran: false, applied: 0, rejected: 0 };
    }

    const categoryOf = new Map((await this.products.listPublicRecords()).map((p) => [p.id, p.categoryName ?? ""]));
    const existing = await this.repo.listConcepts();
    const handwritten = staticConceptKeys();
    const blocked = config.blockedTerms.map(conceptKey);
    const today = vnDate(now);
    let usedToday = existing.filter(
      (c) => c.source === "auto" && (c.status === "applied" || c.status === "removed") && c.decidedAt && vnDate(c.decidedAt) === today,
    ).length;
    let applied = 0;
    let rejected = 0;
    let overQuota = 0;

    for (const [i, candidate] of candidates.entries()) {
      const key = conceptKey(candidate.query);
      const prior = existing.filter((c) => conceptKey(c.keyPhrase) === key);
      if (prior.some((c) => c.status === "applied")) continue;

      const hits = this.index.nearest(vectors[i]!, RULES.neighbors, -1);
      const similarity = Math.min(1, Math.max(0, hits[0]?.similarity ?? 0));
      const close = hits.filter((h) => h.similarity >= RULES.minSimilarity);
      const category = majority((close.length ? close : hits.slice(0, 1)).map((h) => categoryOf.get(h.productId) ?? "").filter(Boolean));
      if (prior.some((c) => c.status === "removed" && c.targetValue === category)) continue;

      let reason: RejectReason | null = null;
      if (handwritten.has(key)) reason = "duplicate_key";
      else if (blocked.some((term) => containsPhrase(key, term))) reason = "blocked_term";
      else if (candidate.count < RULES.minRepeats) reason = "too_few_repeats";
      else if (!category || similarity < RULES.minSimilarity) reason = "below_similarity";
      else if (usedToday >= RULES.dailyQuota) reason = "daily_quota";

      await this.repo.saveConcept(
        {
          keyPhrase: candidate.query,
          targetType: category ? "category" : "none",
          targetValue: category ?? "",
          status: reason === null ? "applied" : reason === "blocked_term" ? "blocked" : "rejected",
          source: "auto",
          confidence: Math.round(similarity * 10_000) / 10_000,
          queryCount: candidate.count,
          rejectReason: reason,
          decidedBy: null,
          decidedAt: now.toISOString(),
        },
        now,
      );
      if (reason === null) {
        applied++;
        usedToday++;
      } else {
        rejected++;
        if (reason === "daily_quota") overQuota++;
      }
    }
    if (overQuota) await this.repo.raiseAlert("quota_exceeded", usedToday + overQuota, RULES.dailyQuota, now);
    this.learned.reset();
    return { ran: true, applied, rejected };
  }

  private async checkEmptySpike(logs: QueryLog[], now: Date): Promise<void> {
    const today = vnDate(now);
    const from = addDays(today, -RULES.windowDays);
    const current = logs.filter((l) => vnDate(l.searchedAt) === today);
    const previous = logs.filter((l) => vnDate(l.searchedAt) < today && vnDate(l.searchedAt) >= from);
    if (current.length < RULES.spikeMinSearches || !previous.length) return;
    const emptyRate = (list: QueryLog[]) => list.filter((l) => l.resultCount === 0).length / list.length;
    const rate = emptyRate(current);
    const threshold = Math.max(emptyRate(previous) * RULES.spikeFactor, RULES.spikeFloor);
    if (rate >= threshold) await this.repo.raiseAlert("empty_rate_spike", rate, threshold, now);
  }

  concepts(status?: SearchConcept["status"]): Promise<SearchConcept[]> {
    return this.repo.listConcepts().then((all) => (status ? all.filter((c) => c.status === status) : all));
  }

  /** Gỡ một cặp đang áp dụng; cặp đã gỡ không được vòng đề xuất thêm lại. */
  async remove(conceptId: string, reason: string, userId: string): Promise<SearchConcept> {
    const concept = (await this.repo.listConcepts()).find((c) => c.id === conceptId);
    if (!concept) throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không có khái niệm này");
    if (concept.status !== "applied") {
      throw new ProblemException(HttpStatus.CONFLICT, "CONCEPT_NOT_APPLIED", "Chỉ gỡ được khái niệm đang áp dụng");
    }
    const now = this.clock.now();
    const saved = await this.repo.saveConcept({ ...concept, status: "removed", rejectReason: reason, decidedBy: userId, decidedAt: now.toISOString() }, now);
    this.learned.reset();
    return saved;
  }

  async state(): Promise<State> {
    const [config, alerts] = await Promise.all([this.repo.getConfig(), this.repo.openAlerts()]);
    return { enabled: config.enabled, blockedTerms: config.blockedTerms, alerts };
  }

  async update(changes: Schema<"SearchDictionaryUpdate">, userId: string): Promise<State> {
    const config = await this.repo.getConfig();
    const blockedTerms = changes.blockedTerms?.map((t) => t.trim()).filter(Boolean) ?? config.blockedTerms;
    await this.repo.saveConfig({ enabled: changes.enabled ?? config.enabled, blockedTerms: [...new Set(blockedTerms)] }, userId);
    this.learned.reset();
    return this.state();
  }

  async acknowledge(alertId: string, userId: string): Promise<void> {
    if (!(await this.repo.acknowledgeAlert(alertId, userId))) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không có cảnh báo đang mở mang mã này");
    }
  }
}
