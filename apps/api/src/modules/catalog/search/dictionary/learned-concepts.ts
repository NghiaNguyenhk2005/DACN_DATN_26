import { Injectable, Logger } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../../../core/demo-reset.registry";
import { tokenize } from "../text-match";
import { SearchDictionaryRepository } from "./search-dictionary.repository";

/** Khóa so khớp: các từ bỏ dấu, cách nhau một dấu cách. */
export const conceptKey = (text: string) =>
  tokenize(text)
    .map((t) => t.folded)
    .join(" ");

/** Cache các khái niệm đang áp dụng cho nhánh ngữ nghĩa; làm mới khi từ điển hoặc công tắc đổi. */
@Injectable()
export class LearnedConcepts implements Resettable {
  private readonly logger = new Logger(LearnedConcepts.name);
  private cache: Promise<{ enabled: boolean; categories: Map<string, string[]> }> | null = null;

  constructor(
    private readonly repo: SearchDictionaryRepository,
    registry: DemoResetRegistry,
  ) {
    registry.register(this);
  }

  reset(): void {
    this.cache = null;
  }

  async enabled(): Promise<boolean> {
    return (await this.load()).enabled;
  }

  /** Danh mục đã học cho câu tìm; chỉ khớp nguyên câu. Rỗng khi tắt công tắc hoặc đọc kho lỗi. */
  async categoriesFor(query: string): Promise<string[]> {
    try {
      const { enabled, categories } = await this.load();
      return enabled ? (categories.get(conceptKey(query)) ?? []) : [];
    } catch (error) {
      this.logger.warn(`Chưa đọc được từ điển đã học: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }
  }

  private load() {
    this.cache ??= this.read().catch((error: unknown) => {
      this.cache = null;
      throw error;
    });
    return this.cache;
  }

  private async read() {
    const [config, concepts] = await Promise.all([this.repo.getConfig(), this.repo.listConcepts()]);
    const categories = new Map<string, string[]>();
    for (const c of concepts) {
      if (c.status !== "applied" || c.targetType !== "category") continue;
      const key = conceptKey(c.keyPhrase);
      categories.set(key, [...(categories.get(key) ?? []), c.targetValue]);
    }
    return { enabled: config.enabled, categories };
  }
}
