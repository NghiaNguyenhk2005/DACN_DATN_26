import { Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../../core/demo-reset.registry";
import type { OrderAlertRule, RateFinding } from "./monitoring-rules";
import { OrderAlertRepository, type OrderAlert } from "./order-alert.repository";

@Injectable()
export class InMemoryOrderAlertRepository extends OrderAlertRepository implements Resettable {
  private alerts: (OrderAlert & { acknowledgedBy: string | null })[] = [];
  private nextId = 1;

  constructor(registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  reset(): void {
    this.alerts = [];
    this.nextId = 1;
  }

  async open(): Promise<OrderAlert[]> {
    return this.alerts.filter((a) => !a.acknowledgedBy).reverse()
      .map(({ id, rule, observed, threshold, createdAt }) => ({ id, rule, observed, threshold, createdAt }));
  }

  async raisedSince(rule: OrderAlertRule, since: Date): Promise<boolean> {
    return this.alerts.some((a) => a.rule === rule && (!a.acknowledgedBy || a.createdAt >= since.toISOString()));
  }

  async raise(finding: RateFinding, at: Date): Promise<void> {
    this.alerts.push({ ...finding, id: String(this.nextId++), createdAt: at.toISOString(), acknowledgedBy: null });
  }

  async acknowledge(id: string, userId: string): Promise<boolean> {
    const alert = this.alerts.find((a) => a.id === id && !a.acknowledgedBy);
    if (!alert) return false;
    alert.acknowledgedBy = userId;
    return true;
  }
}
