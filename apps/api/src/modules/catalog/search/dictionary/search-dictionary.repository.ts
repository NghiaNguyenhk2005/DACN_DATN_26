import type { Schema } from "@farmery/contract";

export type SearchConcept = Schema<"SearchConcept">;
export type SearchAlert = Schema<"SearchAlert">;

/** Một lượt tìm trong nhật ký ẩn danh. */
export interface QueryLog {
  query: string;
  resultCount: number;
  searchedAt: Date;
}

export interface DictionaryConfig {
  enabled: boolean;
  blockedTerms: string[];
}

/** Khóa nhận diện một cặp là (keyPhrase, targetType, targetValue). */
export type ConceptDraft = Omit<SearchConcept, "id" | "createdAt">;

export abstract class SearchDictionaryRepository {
  abstract addLog(log: QueryLog): Promise<void>;
  abstract logsSince(since: Date): Promise<QueryLog[]>;
  abstract purgeLogsBefore(before: Date): Promise<void>;

  /** Mới nhất đứng trước. */
  abstract listConcepts(): Promise<SearchConcept[]>;
  /** Thêm mới, hoặc ghi đè cặp đã có cùng khóa và đích. */
  abstract saveConcept(draft: ConceptDraft, at: Date): Promise<SearchConcept>;

  abstract getConfig(): Promise<DictionaryConfig>;
  abstract saveConfig(config: DictionaryConfig, userId: string): Promise<void>;

  abstract openAlerts(): Promise<SearchAlert[]>;
  /** Bỏ qua nếu cùng luật còn một cảnh báo đang mở. */
  abstract raiseAlert(rule: SearchAlert["rule"], observed: number, threshold: number, at: Date): Promise<void>;
  /** false khi không có cảnh báo đang mở mang mã này. */
  abstract acknowledgeAlert(alertId: string, userId: string): Promise<boolean>;
}
