import { HttpStatus, Injectable } from "@nestjs/common";
import { Clock } from "../../core/clock";
import { ProblemException } from "../../core/problem";
import { NotificationRepository } from "./notification.repository";

@Injectable()
export class NotificationService {
  constructor(
    private readonly repo: NotificationRepository,
    private readonly clock: Clock,
  ) {}

  async list(userId: string, cursor?: string, limit?: number) {
    const size = limit && limit > 0 ? Math.min(limit, 100) : 20;
    const parsed = Number(cursor ?? 0);
    const offset = Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
    const [{ items, total }, unreadCount] = await Promise.all([
      this.repo.list(userId, offset, size),
      this.repo.unreadCount(userId),
    ]);
    return { items, nextCursor: offset + size < total ? String(offset + size) : null, unreadCount };
  }

  async markRead(userId: string, id: string): Promise<void> {
    if (!(await this.repo.markRead(userId, id, this.clock.now()))) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy thông báo");
    }
  }

  markAllRead(userId: string): Promise<void> {
    return this.repo.markAllRead(userId, this.clock.now());
  }
}
