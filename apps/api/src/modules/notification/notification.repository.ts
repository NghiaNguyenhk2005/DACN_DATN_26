import type { Schema } from "@farmery/contract";

export type NotificationItem = Schema<"Notification">;
export type NewNotification = Omit<NotificationItem, "id" | "readAt"> & { userId: string };

export abstract class NotificationRepository {
  abstract add(input: NewNotification): Promise<void>;
  /** Mới nhất trước. */
  abstract list(userId: string, offset: number, limit: number): Promise<{ items: NotificationItem[]; total: number }>;
  abstract unreadCount(userId: string): Promise<number>;
  /** false khi thông báo không thuộc người này. */
  abstract markRead(userId: string, id: string, at: Date): Promise<boolean>;
  abstract markAllRead(userId: string, at: Date): Promise<void>;
  /** Thông báo đầu tiên của một sự kiện trỏ tới `link`, để tìm lại người nhận của đơn. */
  abstract findByLink(eventType: string, link: string): Promise<(NotificationItem & { userId: string }) | null>;
}
