import type { Schema } from "@farmery/contract";
import { addDays, vnClock, vnInstant } from "../../../core/vn-time";
import type { StockHolding } from "../../inventory/stock.types";
import type { OrderRecord } from "../../retail/order.types";
import type { ResolvedSettings } from "../platform-settings.repository";

export type MonitoringItem = Schema<"MonitoringItem">;
export type OrderAlertRule = "complaint_rate" | "cancel_rate";

export interface OpenReturn {
  orderId: string;
  reason: string;
  dueAt: string;
}

export interface RateFinding {
  rule: OrderAlertRule;
  /** Tỷ lệ 0–1, làm tròn 4 chữ số như cột `threshold_alerts`. */
  observed: number;
  threshold: number;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
export const COMPLAINT_WINDOW_DAYS = 7;
export const CANCEL_WINDOW_HOURS = 24;

const WAITING_FOR_TRIP: readonly OrderRecord["status"][] = ["paid", "packing"];
export const UNDELIVERED: readonly OrderRecord["status"][] = [...WAITING_FOR_TRIP, "on_trip", "handed_to_3pl", "delivering"];

function level(at: Date, warnFrom: number, criticalFrom: number): MonitoringItem["level"] | null {
  if (at.getTime() >= criticalFrom) return "critical";
  return at.getTime() >= warnFrom ? "warning" : null;
}

/** Đỏ trước, rồi tới mốc hạn sớm nhất. */
function sorted(items: MonitoringItem[]): MonitoringItem[] {
  return items.sort((a, b) => a.level.localeCompare(b.level) || a.dueAt.localeCompare(b.dueAt));
}

/** Lô cận hạn: dòng tồn của Farmery còn hàng; hạn dùng tính hết ngày ghi trên lô. */
export function expiringLots(holdings: StockHolding[], now: Date, cfg: ResolvedSettings): MonitoringItem[] {
  const today = vnClock(now).date;
  const warnUntil = addDays(today, cfg.expiryWarnDays);
  return sorted(holdings.filter((h) => h.ownerType === "farmery" && h.qtyOnHand > 0 && h.bestBefore <= warnUntil).map((h) => ({
    kind: "holding", refId: h.id, level: h.bestBefore < today ? "critical" : "warning",
    title: `${h.productName} · ${h.batchCode}`, detail: `Còn ${h.qtyOnHand} ${h.saleUnit}`,
    dueAt: vnInstant(addDays(h.bestBefore, 1), "00:00").toISOString(),
  })));
}

/** Giờ xuất bến của đơn: tối hôm trước ngày giao, nhưng không sớm hơn chuyến đầu tiên sau giờ chốt của lúc đặt. */
export function departureOf(order: OrderRecord, cfg: ResolvedSettings): Date {
  const placed = vnClock(new Date(order.placedAt));
  const earliest = placed.time >= cfg.cutoffTime ? addDays(placed.date, 1) : placed.date;
  const wanted = addDays(order.deliveryDate, -1);
  return vnInstant(wanted > earliest ? wanted : earliest, cfg.tripDepartureTime);
}

/** Chuyến trong ngày: tới giờ xuất bến mà đơn đã thanh toán chưa rời kho. */
export function missedTrips(orders: OrderRecord[], now: Date, cfg: ResolvedSettings): MonitoringItem[] {
  return sorted(orders.filter((o) => WAITING_FOR_TRIP.includes(o.status)).flatMap((o) => {
    const due = departureOf(o, cfg);
    const found = level(now, due.getTime(), due.getTime() + cfg.tripLateMinutes * MINUTE + 1);
    return found ? [orderItem(o, found, due, "Chưa lên chuyến")] : [];
  }));
}

/** Đơn trễ: cảnh báo sớm cho đơn đang giao; mọi đơn chưa giao xong khi hết khung giờ đều là trễ. */
export function lateOrders(orders: OrderRecord[], now: Date, cfg: ResolvedSettings): MonitoringItem[] {
  return sorted(orders.filter((o) => UNDELIVERED.includes(o.status)).flatMap((o) => {
    const due = vnInstant(o.deliveryDate, o.deliverySlot.slice(-5));
    const found = level(now, due.getTime() - cfg.deliveryWarnMinutes * MINUTE, due.getTime() + 1);
    if (!found || (found === "warning" && o.status !== "delivering")) return [];
    return [orderItem(o, found, due, `Khung giao ${o.deliverySlot}`)];
  }));
}

export function dueComplaints(returns: OpenReturn[], orders: OrderRecord[], now: Date, cfg: ResolvedSettings): MonitoringItem[] {
  const byId = new Map(orders.map((o) => [o.id, o]));
  return sorted(returns.flatMap((r) => {
    const due = new Date(r.dueAt);
    const found = level(now, due.getTime() - cfg.complaintWarnHours * HOUR, due.getTime() + 1);
    const order = byId.get(r.orderId);
    return found && order ? [orderItem(order, found, due, r.reason)] : [];
  }));
}

/** Hai luật tỷ lệ của FR10.2; mẫu dưới `alertMinOrders` đơn thì không kết luận. */
export function abnormalRates(orders: OrderRecord[], now: Date, cfg: ResolvedSettings): RateFinding[] {
  const since = (ms: number) => new Date(now.getTime() - ms).toISOString();
  const reached = (o: OrderRecord, status: OrderRecord["status"], from: string) =>
    o.timeline.some((e) => e.toStatus === status && e.occurredAt >= from);
  const delivered = orders.filter((o) => reached(o, "delivered", since(COMPLAINT_WINDOW_DAYS * DAY)));
  const placed = orders.filter((o) => o.placedAt >= since(CANCEL_WINDOW_HOURS * HOUR));

  const check = (rule: OrderAlertRule, base: OrderRecord[], hits: number, percent: number): RateFinding[] => {
    if (base.length < cfg.alertMinOrders || hits === 0) return [];
    const observed = Math.round((hits / base.length) * 10_000) / 10_000;
    const threshold = percent / 100;
    return observed >= threshold ? [{ rule, observed, threshold }] : [];
  };
  return [
    ...check("complaint_rate", delivered, delivered.filter((o) => reached(o, "disputed", "")).length, cfg.complaintRatePercent),
    ...check("cancel_rate", placed, placed.filter((o) => o.status === "cancelled").length, cfg.cancelRatePercent),
  ];
}

function orderItem(o: OrderRecord, found: MonitoringItem["level"], due: Date, detail: string): MonitoringItem {
  return { kind: "order", refId: o.id, level: found, title: o.orderCode, detail, dueAt: due.toISOString() };
}
