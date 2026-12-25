import { randomInt } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { APP_CONFIG, type AppConfig } from "../../core/app-config";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, currentPrisma, type PrismaClient } from "../../core/prisma";
import type { ReturnRequest as ReturnRow, TransferTrip as TripRow, TripOrder } from "../../generated/prisma/client";

type ReturnCase = Schema<"RetailReturnCase">;
type Trip = Schema<"RetailTransferTrip">;
type TripWithOrders = TripRow & { tripOrders: TripOrder[] };

function tripDto(row: TripWithOrders): Trip {
  return {
    id: String(row.id), code: row.tripCode, orderIds: row.tripOrders.map((o) => String(o.orderId)),
    status: row.status === "handed_over" ? "handed_over" : "departed",
  };
}

function returnDto(row: ReturnRow): ReturnCase {
  const decision = row.decision;
  return {
    id: String(row.id), reason: row.description ?? "", photoUrl: row.photoUrl ?? "",
    decision: decision === "partial_refund" ? "full_refund" : decision,
  };
}

function publicCase({ id, reason, photoUrl, decision }: ReturnCase): ReturnCase {
  return { id, reason, photoUrl, decision };
}

@Injectable()
export class FulfillmentRepository implements Resettable {
  private trips = new Map<string, Trip>();
  private returns = new Map<string, ReturnCase & { dueAt: string }>();
  private sequence = 0;

  constructor(
    @Inject(PRISMA_CLIENT) private readonly client: PrismaClient | null,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    registry: DemoResetRegistry,
  ) {
    registry.register(this);
  }

  private get db() {
    return this.client && this.config.storage === "prisma" ? currentPrisma(this.client) : null;
  }

  async reset(): Promise<void> {
    this.trips.clear();
    this.returns.clear();
    const db = this.db;
    if (!db) return;
    await db.message.deleteMany({ where: { returnRequestId: { not: null } } });
    await db.returnRequest.deleteMany();
    await db.tripOrder.deleteMany();
    await db.transferTrip.deleteMany({ where: { shipments: { none: {} } } });
  }

  async listTrips(): Promise<Trip[]> {
    const db = this.db;
    if (!db) return Array.from(this.trips.values()).reverse();
    return (await db.transferTrip.findMany({
      where: { status: { in: ["departed", "handed_over"] } }, include: { tripOrders: true },
      orderBy: { id: "desc" }, take: 100,
    })).map(tripDto);
  }

  async findTrip(id: string): Promise<Trip | null> {
    const db = this.db;
    if (!db) return this.trips.get(id) ?? null;
    const row = await db.transferTrip.findUnique({ where: { id: BigInt(id) }, include: { tripOrders: true } });
    return row ? tripDto(row) : null;
  }

  async hasTrip(orderId: string): Promise<boolean> {
    const db = this.db;
    if (!db) return Array.from(this.trips.values()).some((trip) => trip.orderIds.includes(orderId));
    return !!await db.tripOrder.findFirst({ where: { orderId: BigInt(orderId) } });
  }

  async depart(orderIds: string[], actorId: string, now: Date): Promise<Trip> {
    const db = this.db;
    const code = `TC-${now.toISOString().slice(0, 10).replaceAll("-", "")}-${randomInt(100000, 1000000)}`;
    if (!db) {
      const trip = { id: String(++this.sequence), code, orderIds, status: "departed" } as const;
      this.trips.set(trip.id, trip);
      return trip;
    }
    return tripDto(await db.transferTrip.create({
      data: {
        tripCode: code, tripDate: now, createdBy: BigInt(actorId), status: "departed", departedAt: now,
        tripOrders: { create: orderIds.map((id) => ({ orderId: BigInt(id), loadedAt: now })) },
      },
      include: { tripOrders: true },
    }));
  }

  async handover(trip: Trip, now: Date): Promise<Trip> {
    const db = this.db;
    if (!db) {
      const updated = { ...trip, status: "handed_over" } as const;
      this.trips.set(trip.id, updated);
      return updated;
    }
    return tripDto(await db.transferTrip.update({
      where: { id: BigInt(trip.id) }, data: { status: "handed_over", handedOverAt: now },
      include: { tripOrders: true },
    }));
  }

  async findReturn(orderId: string): Promise<ReturnCase | null> {
    const db = this.db;
    if (!db) {
      const found = this.returns.get(orderId);
      return found ? publicCase(found) : null;
    }
    const row = await db.returnRequest.findFirst({ where: { orderId: BigInt(orderId) }, orderBy: { id: "desc" } });
    return row ? returnDto(row) : null;
  }

  /** Yêu cầu đổi trả chưa có quyết định, kèm hạn quyết định. */
  async openReturns(): Promise<{ orderId: string; reason: string; dueAt: string }[]> {
    const db = this.db;
    if (!db) {
      return Array.from(this.returns, ([orderId, r]) => ({ orderId, reason: r.reason, dueAt: r.dueAt, decision: r.decision }))
        .filter((r) => !r.decision).map(({ orderId, reason, dueAt }) => ({ orderId, reason, dueAt }));
    }
    const rows = await db.returnRequest.findMany({ where: { decision: null }, orderBy: { dueAt: "asc" } });
    return rows.map((r) => ({ orderId: String(r.orderId), reason: r.description ?? "", dueAt: r.dueAt.toISOString() }));
  }

  async fileReturn(orderId: string, buyerId: string, amount: number, input: Schema<"RetailReturnInput">, now: Date, dueAt: Date): Promise<ReturnCase> {
    const db = this.db;
    if (!db) {
      const entry = { id: String(++this.sequence), ...input, decision: null };
      this.returns.set(orderId, { ...entry, dueAt: dueAt.toISOString() });
      return entry;
    }
    return returnDto(await db.returnRequest.create({ data: {
      orderId: BigInt(orderId), buyerUserId: BigInt(buyerId), claimedAmount: amount, requestType: "quality",
      description: input.reason, photoUrl: input.photoUrl, claimDeadline: now, evidenceIds: [], createdAt: now, dueAt,
    } }));
  }

  async decideReturn(orderId: string, entry: ReturnCase, decision: NonNullable<ReturnCase["decision"]>, actorId: string, amount: number, now: Date): Promise<ReturnCase> {
    const db = this.db;
    if (!db) {
      const updated = { ...entry, decision };
      this.returns.set(orderId, { ...updated, dueAt: this.returns.get(orderId)?.dueAt ?? now.toISOString() });
      return updated;
    }
    return returnDto(await db.returnRequest.update({
      where: { id: BigInt(entry.id) },
      data: { decision, handledBy: BigInt(actorId), refundAmount: decision === "full_refund" ? amount : null, decidedAt: now, status: "resolved" },
    }));
  }
}
