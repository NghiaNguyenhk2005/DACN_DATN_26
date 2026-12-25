import { Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { NotificationRepository, type NewNotification, type NotificationItem } from "./notification.repository";

type Row = NotificationItem & { userId: string };
const toItem = (row: Row): NotificationItem => {
  const item: NotificationItem & { userId?: string } = { ...row };
  delete item.userId;
  return item;
};

@Injectable()
export class InMemoryNotificationRepository extends NotificationRepository implements Resettable {
  private rows: Row[] = [];
  private nextId = 1;

  constructor(registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  reset(): void {
    this.rows = [];
    this.nextId = 1;
  }

  async add(input: NewNotification): Promise<void> {
    this.rows.push({ ...input, id: String(this.nextId++), readAt: null });
  }

  async list(userId: string, offset: number, limit: number) {
    const mine = this.rows.filter((r) => r.userId === userId).reverse();
    return { items: mine.slice(offset, offset + limit).map(toItem), total: mine.length };
  }

  async unreadCount(userId: string): Promise<number> {
    return this.rows.filter((r) => r.userId === userId && !r.readAt).length;
  }

  async markRead(userId: string, id: string, at: Date): Promise<boolean> {
    const row = this.rows.find((r) => r.id === id && r.userId === userId);
    if (!row) return false;
    row.readAt ??= at.toISOString();
    return true;
  }

  async markAllRead(userId: string, at: Date): Promise<void> {
    for (const row of this.rows) if (row.userId === userId) row.readAt ??= at.toISOString();
  }

  async findByLink(eventType: string, link: string) {
    const row = this.rows.find((r) => r.eventType === eventType && r.link === link);
    return row ? { ...row } : null;
  }
}
