import { HttpStatus, Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import type { RoleCode, Schema } from "@farmery/contract";
import { Clock } from "../../../core/clock";
import { KeyedMutex } from "../../../core/mutex";
import { ProblemException } from "../../../core/problem";
import { SearchDictionaryService } from "../../catalog/search/dictionary/search-dictionary.service";
import { InventoryService } from "../../inventory/inventory.service";
import type { OrderRecord } from "../../retail/order.types";
import { RetailService } from "../../retail/retail.service";
import type { ResolvedSettings } from "../platform-settings.repository";
import { SettingsService } from "../settings.service";
import {
  CANCEL_WINDOW_HOURS, COMPLAINT_WINDOW_DAYS, abnormalRates, dueComplaints, expiringLots, lateOrders, missedTrips,
  type MonitoringItem,
} from "./monitoring-rules";
import { OrderAlertRepository, type OrderAlert } from "./order-alert.repository";

type Board = Schema<"MonitoringBoard">;
type TileKey = Schema<"MonitoringTile">["key"];
type SearchAlert = Schema<"SearchAlert">;

const CHECK_INTERVAL_MS = 10 * 60_000;
/** Đã xác nhận thì luật đó im trong 24 giờ, tránh báo lại ngay khi tỷ lệ chưa kịp hạ. */
const QUIET_MS = 24 * 3_600_000;
const MAX_ITEMS = 50;

const VIEWERS: Record<TileKey, readonly RoleCode[]> = {
  expiring_lots: ["staff_sourcing", "staff_warehouse", "staff_operations"],
  trips: ["staff_warehouse", "staff_operations"],
  late_orders: ["staff_operations"],
  complaints: ["staff_operations"],
  alerts: ["staff_operations", "platform_owner"],
};

const percent = (rate: number) => `${(Math.round(rate * 1000) / 10).toLocaleString("vi-VN")}%`;

// Bảng giám sát (FR10.5) và hai luật tỷ lệ của FR10.2: gom số liệu từ kho, đơn lẻ và từ điển tìm kiếm.
@Injectable()
export class MonitoringService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MonitoringService.name);
  private readonly mutex = new KeyedMutex();
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly retail: RetailService,
    private readonly inventory: InventoryService,
    private readonly dictionary: SearchDictionaryService,
    private readonly settings: SettingsService,
    private readonly alerts: OrderAlertRepository,
    private readonly clock: Clock,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(
      () => void this.checkRates().catch((e: unknown) => this.logger.warn(`Chưa kiểm được luật ngưỡng: ${e instanceof Error ? e.message : String(e)}`)),
      CHECK_INTERVAL_MS,
    );
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  async board(roles: readonly RoleCode[]): Promise<Board> {
    const now = this.clock.now();
    const cfg = await this.settings.get();
    const sees = (key: TileKey) => VIEWERS[key].some((r) => roles.includes(r));
    const { orders, returns } = sees("trips") || sees("alerts") ? await this.retail.monitoringData() : { orders: [], returns: [] };

    const build: Record<TileKey, () => MonitoringItem[] | Promise<MonitoringItem[]>> = {
      expiring_lots: async () => expiringLots(await this.inventory.listHoldings({}), now, cfg),
      trips: () => missedTrips(orders, now, cfg),
      late_orders: () => lateOrders(orders, now, cfg),
      complaints: () => dueComplaints(returns, orders, now, cfg),
      alerts: () => this.alertItems(orders, now, cfg),
    };
    const tiles = [];
    for (const key of (Object.keys(VIEWERS) as TileKey[]).filter(sees)) {
      const items = await build[key]();
      const critical = items.filter((i) => i.level === "critical").length;
      tiles.push({ key, warning: items.length - critical, critical, items: items.slice(0, MAX_ITEMS) });
    }
    return { generatedAt: now.toISOString(), tiles };
  }

  async acknowledge(alertId: string, userId: string): Promise<void> {
    if (!(await this.alerts.acknowledge(alertId, userId))) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không có cảnh báo đang mở mang mã này");
    }
  }

  async checkRates(): Promise<void> {
    const [{ orders }, cfg] = await Promise.all([this.retail.monitoringData(), this.settings.get()]);
    await this.raiseFindings(orders, this.clock.now(), cfg);
  }

  private raiseFindings(orders: OrderRecord[], now: Date, cfg: ResolvedSettings): Promise<void> {
    return this.mutex.runExclusive("rates", async () => {
      for (const finding of abnormalRates(orders, now, cfg)) {
        if (await this.alerts.raisedSince(finding.rule, new Date(now.getTime() - QUIET_MS))) continue;
        await this.alerts.raise(finding, now);
      }
    });
  }

  private async alertItems(orders: OrderRecord[], now: Date, cfg: ResolvedSettings): Promise<MonitoringItem[]> {
    await this.raiseFindings(orders, now, cfg);
    const [own, search] = await Promise.all([this.alerts.open(), this.dictionary.state()]);
    return [...own.map(orderAlertItem), ...search.alerts.map(searchAlertItem)];
  }
}

function orderAlertItem(a: OrderAlert): MonitoringItem {
  const [title, scope] = a.rule === "complaint_rate"
    ? ["Tỷ lệ khiếu nại cao", `đơn giao trong ${COMPLAINT_WINDOW_DAYS} ngày`]
    : ["Tỷ lệ hủy đơn bất thường", `đơn đặt trong ${CANCEL_WINDOW_HOURS} giờ`];
  return {
    kind: "order_alert", refId: a.id, level: "critical", title,
    detail: `${percent(a.observed)} số ${scope}, ngưỡng ${percent(a.threshold)}`, dueAt: a.createdAt,
  };
}

function searchAlertItem(a: SearchAlert): MonitoringItem {
  const text: Record<SearchAlert["rule"], [string, string]> = {
    empty_rate_spike: ["Nhiều câu tìm không ra kết quả", `${percent(a.observedValue)} hôm nay, ngưỡng ${percent(a.thresholdValue)}`],
    quota_exceeded: ["Từ điển vượt hạn mức đề xuất", `${a.observedValue} đề xuất, hạn mức ${a.thresholdValue} mỗi ngày`],
    ai_unavailable: ["Dịch vụ AI không phản hồi", "Tìm kiếm vẫn chạy bằng từ khóa"],
  };
  const [title, detail] = text[a.rule];
  return { kind: "search_alert", refId: a.id, level: "critical", title, detail, dueAt: a.createdAt };
}
