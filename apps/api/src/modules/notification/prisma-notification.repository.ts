import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, type PrismaClient } from "../../core/prisma";
import { NotificationRepository, type NewNotification, type NotificationItem } from "./notification.repository";

interface Row {
  id: bigint;
  userId: bigint;
  eventType: string;
  title: string;
  body: string;
  linkTarget: string | null;
  readAt: Date | null;
  createdAt: Date;
}

const toItem = (r: Row): NotificationItem => ({
  id: r.id.toString(),
  eventType: r.eventType,
  title: r.title,
  body: r.body,
  link: r.linkTarget,
  readAt: r.readAt?.toISOString() ?? null,
  createdAt: r.createdAt.toISOString(),
});

@Injectable()
export class PrismaNotificationRepository extends NotificationRepository implements Resettable {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  async reset(): Promise<void> {
    await this.prisma.notification.deleteMany();
  }

  async add(input: NewNotification): Promise<void> {
    await this.prisma.notification.create({
      data: {
        userId: BigInt(input.userId),
        eventType: input.eventType,
        title: input.title,
        body: input.body,
        linkTarget: input.link,
        createdAt: new Date(input.createdAt),
      },
    });
  }

  async list(userId: string, offset: number, limit: number) {
    const where = { userId: BigInt(userId) };
    const [rows, total] = await Promise.all([
      this.prisma.notification.findMany({ where, orderBy: { id: "desc" }, skip: offset, take: limit }),
      this.prisma.notification.count({ where }),
    ]);
    return { items: rows.map(toItem), total };
  }

  unreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId: BigInt(userId), readAt: null } });
  }

  async markRead(userId: string, id: string, at: Date): Promise<boolean> {
    if (!/^[0-9]{1,18}$/.test(id)) return false;
    const where = { id: BigInt(id), userId: BigInt(userId) };
    if (!(await this.prisma.notification.findFirst({ where, select: { id: true } }))) return false;
    await this.prisma.notification.updateMany({ where: { ...where, readAt: null }, data: { readAt: at } });
    return true;
  }

  async markAllRead(userId: string, at: Date): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId: BigInt(userId), readAt: null }, data: { readAt: at } });
  }

  async findByLink(eventType: string, link: string) {
    const row = await this.prisma.notification.findFirst({ where: { eventType, linkTarget: link }, orderBy: { id: "asc" } });
    return row ? { ...toItem(row), userId: row.userId.toString() } : null;
  }
}
