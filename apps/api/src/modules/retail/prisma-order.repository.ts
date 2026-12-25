import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, currentPrisma, inPrismaTransaction, type PrismaClient } from "../../core/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { OrderRepository, type OrderFilter } from "./order.repository";
import type { CancelReason, OrderRecord, OrderStatus, OrderStatusEvent } from "./order.types";

const relations = { orderItems: { orderBy: { id: "asc" } }, orderStatusEvents: { orderBy: { id: "asc" } } } satisfies Prisma.OrderInclude;
type Row = Prisma.OrderGetPayload<{ include: typeof relations }>;

function record(row: Row): OrderRecord {
  return {
    id: String(row.id), orderCode: row.orderCode, userId: String(row.buyerUserId), status: row.status,
    address: row.addressSnapshot as OrderRecord["address"],
    deliveryDate: row.deliveryDate.toISOString().slice(0, 10),
    deliverySlot: row.deliverySlot, deliveryNote: row.deliveryNote ?? undefined, paymentOption: row.paymentOption,
    subtotal: Number(row.subtotal), taxAmount: Number(row.taxAmount), shippingFee: Number(row.shippingFee),
    totalAmount: Number(row.totalAmount), placedAt: row.placedAt.toISOString(),
    reserveExpiresAt: row.reserveExpiresAt?.toISOString() ?? null, cancelReason: row.cancelReason as CancelReason | null,
    lineCount: row.lineCount ?? new Set(row.orderItems.map((item) => item.listingId)).size,
    items: row.orderItems.map((item) => ({
      id: String(item.id),
      listingId: String(item.listingId), batchId: String(item.batchId), holdingId: String(item.holdingId),
      productName: item.productName, ...(item.saleUnit ? { saleUnit: item.saleUnit } : {}),
      quantity: Number(item.quantity), unitPrice: Number(item.unitPrice), lineTotal: Number(item.lineTotal),
      batchCode: item.batchCode, traceCode: item.traceCode,
    })),
    timeline: row.orderStatusEvents.map((event) => ({
      toStatus: event.toStatus, source: event.source as OrderStatusEvent["source"],
      note: event.note, occurredAt: event.occurredAt.toISOString(),
    })),
  };
}

function eventData(event: OrderStatusEvent) {
  return { ...event, occurredAt: new Date(event.occurredAt) };
}

@Injectable()
export class PrismaOrderRepository extends OrderRepository implements Resettable {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  async reset(): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.refund.deleteMany({ where: { payment: { sourceType: "retail_order" } } });
      await tx.payment.deleteMany({ where: { sourceType: "retail_order" } });
      await tx.invoice.deleteMany({ where: { sourceType: "retail_order" } });
      await tx.orderStatusEvent.deleteMany();
      await tx.orderItem.deleteMany();
      await tx.order.deleteMany();
      await tx.orderDaySequence.deleteMany();
    });
  }

  async nextId(): Promise<string> {
    const [row] = await currentPrisma(this.prisma).$queryRaw<{ id: bigint }[]>`
      SELECT nextval(pg_get_serial_sequence('retail.orders', 'id')) AS id`;
    if (!row) throw new Error("Không lấy được mã đơn");
    return String(row.id);
  }

  async nextSequence(dayKey: string): Promise<number> {
    const [row] = await currentPrisma(this.prisma).$queryRaw<{ last_number: number }[]>`
      INSERT INTO retail.order_day_sequences (day_key, last_number) VALUES (${dayKey}, 1)
      ON CONFLICT (day_key) DO UPDATE SET last_number = order_day_sequences.last_number + 1
      RETURNING last_number`;
    if (!row) throw new Error("Không lấy được số thứ tự đơn");
    return row.last_number;
  }

  async create(order: OrderRecord): Promise<void> {
    await currentPrisma(this.prisma).order.create({ data: {
      id: BigInt(order.id), orderCode: order.orderCode, buyerUserId: BigInt(order.userId),
      addressSnapshot: { ...order.address }, deliveryDate: new Date(order.deliveryDate),
      deliverySlot: order.deliverySlot, deliveryNote: order.deliveryNote, paymentOption: order.paymentOption, status: order.status,
      subtotal: order.subtotal, taxAmount: order.taxAmount, shippingFee: order.shippingFee, totalAmount: order.totalAmount,
      placedAt: new Date(order.placedAt), reserveExpiresAt: order.reserveExpiresAt ? new Date(order.reserveExpiresAt) : null,
      lineCount: order.lineCount, cancelReason: order.cancelReason,
      orderItems: { createMany: { data: order.items.map((item) => ({
        listingId: BigInt(item.listingId), batchId: BigInt(item.batchId), holdingId: BigInt(item.holdingId),
        productName: item.productName, saleUnit: item.saleUnit, quantity: item.quantity, unitPrice: item.unitPrice,
        lineTotal: item.lineTotal, batchCode: item.batchCode, traceCode: item.traceCode,
      })) } },
      orderStatusEvents: { create: order.timeline.map(eventData) },
    } });
  }

  async update(order: OrderRecord): Promise<void> {
    await inPrismaTransaction(this.prisma, async (tx) => {
      const id = BigInt(order.id);
      const count = await tx.orderStatusEvent.count({ where: { orderId: id } });
      await tx.order.update({ where: { id }, data: {
        status: order.status, cancelReason: order.cancelReason,
        reserveExpiresAt: order.reserveExpiresAt ? new Date(order.reserveExpiresAt) : null,
        completedAt: order.status === "completed" ? new Date(order.timeline.at(-1)!.occurredAt) : null,
        orderStatusEvents: { create: order.timeline.slice(count).map(eventData) },
      } });
    });
  }

  async findById(id: string): Promise<OrderRecord | null> {
    const row = await currentPrisma(this.prisma).order.findUnique({ where: { id: BigInt(id) }, include: relations });
    return row ? record(row) : null;
  }

  async find(filter: OrderFilter): Promise<OrderRecord[]> {
    const rows = await currentPrisma(this.prisma).order.findMany({ where: {
      buyerUserId: filter.userId ? BigInt(filter.userId) : undefined, status: filter.status,
    }, include: relations, orderBy: { id: "desc" } });
    return rows.map(record);
  }

  async findInStatusesOrSince(statuses: readonly OrderStatus[], since: string): Promise<OrderRecord[]> {
    const rows = await currentPrisma(this.prisma).order.findMany({
      where: { OR: [{ status: { in: [...statuses] } }, { placedAt: { gte: new Date(since) } }] }, include: relations,
    });
    return rows.map(record);
  }

  async findHoldsDueBy(isoTime: string): Promise<OrderRecord[]> {
    const rows = await currentPrisma(this.prisma).order.findMany({
      where: { status: "placed", reserveExpiresAt: { lte: new Date(isoTime) } }, include: relations,
    });
    return rows.map(record);
  }
}
