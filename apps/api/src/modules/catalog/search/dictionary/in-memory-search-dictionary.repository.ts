import { Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../../../core/demo-reset.registry";
import { DEFAULT_BLOCKED_TERMS } from "./dictionary-config";
import {
  SearchDictionaryRepository,
  type ConceptDraft,
  type DictionaryConfig,
  type QueryLog,
  type SearchAlert,
  type SearchConcept,
} from "./search-dictionary.repository";

@Injectable()
export class InMemorySearchDictionaryRepository extends SearchDictionaryRepository implements Resettable {
  private logs: QueryLog[] = [];
  private concepts: SearchConcept[] = [];
  private alerts: SearchAlert[] = [];
  private config: DictionaryConfig = { enabled: true, blockedTerms: [...DEFAULT_BLOCKED_TERMS] };
  private nextId = 1;

  constructor(registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  reset(): void {
    this.logs = [];
    this.concepts = [];
    this.alerts = [];
    this.config = { enabled: true, blockedTerms: [...DEFAULT_BLOCKED_TERMS] };
  }

  async addLog(log: QueryLog): Promise<void> {
    this.logs.push({ ...log });
  }

  async logsSince(since: Date): Promise<QueryLog[]> {
    return this.logs.filter((l) => l.searchedAt >= since).map((l) => ({ ...l }));
  }

  async purgeLogsBefore(before: Date): Promise<void> {
    this.logs = this.logs.filter((l) => l.searchedAt >= before);
  }

  async listConcepts(): Promise<SearchConcept[]> {
    return [...this.concepts].reverse().map((c) => ({ ...c }));
  }

  async saveConcept(draft: ConceptDraft, at: Date): Promise<SearchConcept> {
    const i = this.concepts.findIndex(
      (c) => c.keyPhrase === draft.keyPhrase && c.targetType === draft.targetType && c.targetValue === draft.targetValue,
    );
    const saved: SearchConcept =
      i >= 0
        ? { ...this.concepts[i]!, ...draft }
        : { ...draft, id: String(this.nextId++), createdAt: at.toISOString() };
    if (i >= 0) this.concepts[i] = saved;
    else this.concepts.push(saved);
    return { ...saved };
  }

  async getConfig(): Promise<DictionaryConfig> {
    return { ...this.config, blockedTerms: [...this.config.blockedTerms] };
  }

  async saveConfig(config: DictionaryConfig): Promise<void> {
    this.config = { ...config, blockedTerms: [...config.blockedTerms] };
  }

  async openAlerts(): Promise<SearchAlert[]> {
    return [...this.alerts].reverse().map((a) => ({ ...a }));
  }

  async raiseAlert(rule: SearchAlert["rule"], observed: number, threshold: number, at: Date): Promise<void> {
    if (this.alerts.some((a) => a.rule === rule)) return;
    this.alerts.push({ id: String(this.nextId++), rule, observedValue: observed, thresholdValue: threshold, createdAt: at.toISOString() });
  }

  async acknowledgeAlert(alertId: string): Promise<boolean> {
    const before = this.alerts.length;
    this.alerts = this.alerts.filter((a) => a.id !== alertId);
    return this.alerts.length < before;
  }
}
