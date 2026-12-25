import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../../core/demo-reset.registry";
import { PRISMA_CLIENT, type PrismaClient } from "../../../core/prisma";
import type { OrderAlertRule, RateFinding } from "./monitoring-rules";
import { OrderAlertRepository, type OrderAlert } from "./order-alert.repository";

// Dùng chung bảng operations.threshold_alerts với từ điển tìm kiếm, tách nhau bằng tiền tố của rule_key.
const RULE_PREFIX = "orders.";

@Injectable()
export class PrismaOrderAlertRepository extends OrderAlertRepository implements Resettable {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  async reset(): Promise<void> {
    await this.prisma.thresholdAlert.deleteMany({ where: { ruleKey: { startsWith: RULE_PREFIX } } });
  }

  async open(): Promise<OrderAlert[]> {
    const rows = await this.prisma.thresholdAlert.findMany({
      where: { ruleKey: { startsWith: RULE_PREFIX }, status: "open" }, orderBy: { id: "desc" },
    });
    return rows.map((r) => ({
      id: String(r.id), rule: r.ruleKey.slice(RULE_PREFIX.length) as OrderAlertRule,
      observed: Number(r.observedValue), threshold: Number(r.thresholdValue), createdAt: r.createdAt.toISOString(),
    }));
  }

  async raisedSince(rule: OrderAlertRule, since: Date): Promise<boolean> {
    return !!await this.prisma.thresholdAlert.findFirst({
      where: { ruleKey: RULE_PREFIX + rule, OR: [{ status: "open" }, { createdAt: { gte: since } }] }, select: { id: true },
    });
  }

  async raise({ rule, observed, threshold }: RateFinding, at: Date): Promise<void> {
    await this.prisma.thresholdAlert.create({ data: {
      ruleKey: RULE_PREFIX + rule, targetType: "retail_orders", targetId: 0n,
      observedValue: observed, thresholdValue: threshold, createdAt: at,
    } });
  }

  async acknowledge(id: string, userId: string): Promise<boolean> {
    if (!/^\d{1,18}$/.test(id)) return false;
    const { count } = await this.prisma.thresholdAlert.updateMany({
      where: { id: BigInt(id), ruleKey: { startsWith: RULE_PREFIX }, status: "open" },
      data: { status: "acknowledged", acknowledgedBy: BigInt(userId) },
    });
    return count > 0;
  }
}
