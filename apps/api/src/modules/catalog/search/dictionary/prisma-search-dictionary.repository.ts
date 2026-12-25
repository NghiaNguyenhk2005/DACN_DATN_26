import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../../../core/demo-reset.registry";
import { PRISMA_CLIENT, type PrismaClient } from "../../../../core/prisma";
import { DEFAULT_BLOCKED_TERMS } from "./dictionary-config";
import {
  SearchDictionaryRepository,
  type ConceptDraft,
  type DictionaryConfig,
  type QueryLog,
  type SearchAlert,
  type SearchConcept,
} from "./search-dictionary.repository";

const SETTING_KEY = "search_dictionary";
const RULE_PREFIX = "search_dictionary.";

// Bản PostgreSQL: nhật ký và khái niệm ở schema catalog; công tắc ở platform_settings, cảnh báo ở threshold_alerts.
@Injectable()
export class PrismaSearchDictionaryRepository extends SearchDictionaryRepository implements Resettable {
  constructor(
    @Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient,
    registry: DemoResetRegistry,
  ) {
    super();
    registry.register(this);
  }

  async reset(): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.searchQueryLog.deleteMany(),
      this.prisma.searchConcept.deleteMany(),
      this.prisma.platformSetting.deleteMany({ where: { key: SETTING_KEY } }),
      this.prisma.thresholdAlert.deleteMany({ where: { ruleKey: { startsWith: RULE_PREFIX } } }),
    ]);
  }

  async addLog(log: QueryLog): Promise<void> {
    await this.prisma.searchQueryLog.create({
      data: { normalizedQuery: log.query, resultCount: log.resultCount, searchedAt: log.searchedAt },
    });
  }

  async logsSince(since: Date): Promise<QueryLog[]> {
    const rows = await this.prisma.searchQueryLog.findMany({ where: { searchedAt: { gte: since } }, orderBy: { id: "asc" } });
    return rows.map((r) => ({ query: r.normalizedQuery, resultCount: r.resultCount, searchedAt: r.searchedAt }));
  }

  async purgeLogsBefore(before: Date): Promise<void> {
    await this.prisma.searchQueryLog.deleteMany({ where: { searchedAt: { lt: before } } });
  }

  async listConcepts(): Promise<SearchConcept[]> {
    const rows = await this.prisma.searchConcept.findMany({ orderBy: { id: "desc" } });
    return rows.map(toConcept);
  }

  async saveConcept(draft: ConceptDraft, at: Date): Promise<SearchConcept> {
    const { keyPhrase, targetType, targetValue } = draft;
    const data = {
      status: draft.status,
      source: draft.source,
      confidence: draft.confidence,
      queryCount: draft.queryCount,
      rejectReason: draft.rejectReason,
      decidedBy: draft.decidedBy === null ? null : BigInt(draft.decidedBy),
      decidedAt: draft.decidedAt === null ? null : new Date(draft.decidedAt),
    };
    const row = await this.prisma.searchConcept.upsert({
      where: { keyPhrase_targetType_targetValue: { keyPhrase, targetType, targetValue } },
      create: { keyPhrase, targetType, targetValue, ...data, createdAt: at },
      update: data,
    });
    return toConcept(row);
  }

  async getConfig(): Promise<DictionaryConfig> {
    const row = await this.prisma.platformSetting.findUnique({ where: { key: SETTING_KEY } });
    const value = (row?.value ?? {}) as Partial<DictionaryConfig>;
    return { enabled: value.enabled ?? true, blockedTerms: value.blockedTerms ?? [...DEFAULT_BLOCKED_TERMS] };
  }

  async saveConfig(config: DictionaryConfig, userId: string): Promise<void> {
    const data = { value: { ...config }, updatedBy: BigInt(userId), updatedAt: new Date() };
    await this.prisma.platformSetting.upsert({
      where: { key: SETTING_KEY },
      create: { key: SETTING_KEY, description: "Công tắc và danh sách chặn của từ điển tìm kiếm", ...data },
      update: data,
    });
  }

  async openAlerts(): Promise<SearchAlert[]> {
    const rows = await this.prisma.thresholdAlert.findMany({
      where: { ruleKey: { startsWith: RULE_PREFIX }, status: "open" },
      orderBy: { id: "desc" },
    });
    return rows.map((r) => ({
      id: r.id.toString(),
      rule: r.ruleKey.slice(RULE_PREFIX.length) as SearchAlert["rule"],
      observedValue: Number(r.observedValue),
      thresholdValue: Number(r.thresholdValue),
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async raiseAlert(rule: SearchAlert["rule"], observed: number, threshold: number, at: Date): Promise<void> {
    const ruleKey = RULE_PREFIX + rule;
    if (await this.prisma.thresholdAlert.findFirst({ where: { ruleKey, status: "open" } })) return;
    await this.prisma.thresholdAlert.create({
      data: { ruleKey, targetType: "search_dictionary", targetId: 0n, observedValue: observed, thresholdValue: threshold, createdAt: at },
    });
  }

  async acknowledgeAlert(alertId: string, userId: string): Promise<boolean> {
    if (!/^\d{1,18}$/.test(alertId)) return false;
    const { count } = await this.prisma.thresholdAlert.updateMany({
      where: { id: BigInt(alertId), ruleKey: { startsWith: RULE_PREFIX }, status: "open" },
      data: { status: "acknowledged", acknowledgedBy: BigInt(userId) },
    });
    return count > 0;
  }
}

function toConcept(r: {
  id: bigint;
  keyPhrase: string;
  targetType: string;
  targetValue: string;
  status: string;
  source: string;
  confidence: unknown;
  queryCount: number | null;
  rejectReason: string | null;
  decidedBy: bigint | null;
  createdAt: Date;
  decidedAt: Date | null;
}): SearchConcept {
  return {
    id: r.id.toString(),
    keyPhrase: r.keyPhrase,
    targetType: r.targetType as SearchConcept["targetType"],
    targetValue: r.targetValue,
    status: r.status as SearchConcept["status"],
    source: r.source as SearchConcept["source"],
    confidence: r.confidence === null ? null : Number(r.confidence),
    queryCount: r.queryCount,
    rejectReason: r.rejectReason,
    decidedBy: r.decidedBy?.toString() ?? null,
    createdAt: r.createdAt.toISOString(),
    decidedAt: r.decidedAt?.toISOString() ?? null,
  };
}
