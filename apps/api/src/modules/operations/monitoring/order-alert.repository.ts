import type { OrderAlertRule, RateFinding } from "./monitoring-rules";

export interface OrderAlert extends RateFinding {
  id: string;
  createdAt: string;
}

export abstract class OrderAlertRepository {
  /** Mới nhất trước. */
  abstract open(): Promise<OrderAlert[]>;
  /** Có cảnh báo của luật còn mở, hoặc đã lập từ `since` tới nay dù đã xác nhận. */
  abstract raisedSince(rule: OrderAlertRule, since: Date): Promise<boolean>;
  abstract raise(finding: RateFinding, at: Date): Promise<void>;
  /** false khi không có cảnh báo đang mở mang mã này. */
  abstract acknowledge(id: string, userId: string): Promise<boolean>;
}
