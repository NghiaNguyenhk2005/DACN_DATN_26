import { randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../../core/app-config";
import { PRISMA_CLIENT, currentPrisma, nullIfMissing, toDbId, type PrismaClient } from "../../core/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { loadMediaUrls, mediaIdFromUrl } from "../media/prisma-media-urls";
import {
  BatchRepository,
  type Batch,
  type BatchFilter,
  type BatchOnSale,
  type FarmingLog,
} from "./batch.repository";

const batchInclude = { product: { select: { name: true } } } satisfies Prisma.BatchInclude;
type BatchRow = Prisma.BatchGetPayload<{ include: typeof batchInclude }>;

const logInclude = {
  farmingLogs: { select: { id: true }, take: 1 },
  batch: { select: { product: { select: { supplierId: true } } } },
} satisfies Prisma.FarmingLogInclude;
type LogRow = Prisma.FarmingLogGetPayload<{ include: typeof logInclude }>;

const day = (date: Date) => date.toISOString().slice(0, 10);

@Injectable()
export class PrismaBatchRepository extends BatchRepository {
  constructor(
    @Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {
    super();
  }

  /** Lô chưa duyệt có `qr_token` giữ chỗ (cột bắt buộc, duy nhất); mã truy xuất chỉ trả ra khi đã duyệt. */
  private toBatch(row: BatchRow): Batch {
    const traceCode = row.status === "approved" ? row.qrToken : null;
    const recalled = row.recalledAt !== null;
    return {
      id: row.id.toString(),
      productId: row.productId.toString(),
      productName: row.product.name,
      batchCode: row.batchCode,
      harvestDate: day(row.harvestDate),
      bestBefore: day(row.bestBefore),
      declaredQuantity: Number(row.declaredQuantity),
      traceCode,
      traceUrl: traceCode ? `${this.config.corsOrigins[0] ?? "http://localhost:3000"}/truy-xuat/${traceCode}` : null,
      status: row.status,
      rejectReason: recalled ? null : row.rejectReason,
      recallReason: recalled ? row.rejectReason : null,
      recalledAt: row.recalledAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private async toLogs(rows: LogRow[]): Promise<FarmingLog[]> {
    if (rows.length === 0) return [];
    const client = currentPrisma(this.prisma);
    const [mediaUrl, suppliers] = await Promise.all([
      loadMediaUrls(client, rows.flatMap((r) => r.imageIds)),
      client.supplier.findMany({
        where: { id: { in: [...new Set(rows.map((r) => r.batch.product.supplierId))] } },
        select: { id: true, userId: true },
      }),
    ]);
    const ownerOf = new Map(suppliers.map((s) => [s.id, s.userId]));
    const staff = await client.userRole.findMany({
      where: { userId: { in: [...new Set(rows.map((r) => r.enteredBy))] }, role: { notIn: ["seller", "buyer_retail", "buyer_wholesale"] } },
      select: { userId: true },
    });
    const staffIds = new Set(staff.map((s) => s.userId));
    return rows.map((row) => {
      const onBehalf = ownerOf.get(row.batch.product.supplierId) !== row.enteredBy && staffIds.has(row.enteredBy);
      return {
        id: row.id.toString(),
        batchId: row.batchId.toString(),
        activityDate: day(row.activityDate),
        activity: row.activity as FarmingLog["activity"],
        description: row.description,
        imageUrls: row.imageIds.map(mediaUrl),
        supersedesId: row.supersedesId?.toString() ?? null,
        superseded: row.farmingLogs.length > 0,
        enteredBy: {
          userId: row.enteredBy.toString(),
          displayName: onBehalf ? "Nhân viên hỗ trợ vùng" : "Người đại diện nhà cung cấp",
          onBehalf,
        },
        createdAt: row.createdAt.toISOString(),
      };
    });
  }

  async findById(id: string): Promise<Batch | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const row = await currentPrisma(this.prisma).batch.findUnique({ where: { id: key }, include: batchInclude });
    return row ? this.toBatch(row) : null;
  }

  async findByTraceCode(traceCode: string): Promise<Batch | null> {
    const row = await this.prisma.batch.findUnique({ where: { qrToken: traceCode }, include: batchInclude });
    return row ? this.toBatch(row) : null;
  }

  async findApprovedByProductId(productId: string): Promise<BatchOnSale[]> {
    const key = toDbId(productId);
    if (key === null) return [];
    const rows = await this.prisma.batch.findMany({
      where: { productId: key, status: "approved" },
      orderBy: { harvestDate: "desc" },
    });
    return rows.map((b) => ({
      batchCode: b.batchCode,
      harvestDate: day(b.harvestDate),
      bestBefore: day(b.bestBefore),
      traceCode: b.qrToken,
    }));
  }

  async findBatches(filter: BatchFilter): Promise<Batch[]> {
    const productId = filter.productId ? toDbId(filter.productId) : undefined;
    if (productId === null) return [];
    const rows = await this.prisma.batch.findMany({
      where: { productId, status: filter.status },
      include: batchInclude,
      orderBy: { id: "desc" },
    });
    return rows.map((row) => this.toBatch(row));
  }

  async createBatch(batch: Batch): Promise<Batch> {
    const row = await this.prisma.batch.create({
      data: {
        productId: BigInt(batch.productId),
        batchCode: batch.batchCode,
        harvestDate: new Date(batch.harvestDate),
        bestBefore: new Date(batch.bestBefore),
        declaredQuantity: batch.declaredQuantity,
        qrToken: batch.traceCode ?? `unpublished-${randomUUID()}`,
        status: batch.status,
        createdAt: new Date(batch.createdAt),
      },
      include: batchInclude,
    });
    return this.toBatch(row);
  }

  async updateBatch(batchId: string, updates: Partial<Batch>): Promise<Batch | null> {
    const key = toDbId(batchId);
    if (key === null) return null;
    const row = await nullIfMissing(
      this.prisma.batch.update({
        where: { id: key },
        data: {
          status: updates.status,
          declaredQuantity: updates.declaredQuantity,
          harvestDate: updates.harvestDate ? new Date(updates.harvestDate) : undefined,
          bestBefore: updates.bestBefore ? new Date(updates.bestBefore) : undefined,
          recalledAt: updates.recalledAt ? new Date(updates.recalledAt) : updates.recalledAt,
          rejectReason: updates.recallReason ?? updates.rejectReason,
          qrToken: updates.traceCode ?? undefined,
        },
        include: batchInclude,
      }),
    );
    return row ? this.toBatch(row) : null;
  }

  async findFarmingLogsByBatchId(batchId: string): Promise<FarmingLog[]> {
    const key = toDbId(batchId);
    if (key === null) return [];
    const rows = await this.prisma.farmingLog.findMany({
      where: { batchId: key },
      include: logInclude,
      orderBy: [{ activityDate: "asc" }, { createdAt: "asc" }],
    });
    return this.toLogs(rows);
  }

  async findFarmingLogById(logId: string): Promise<FarmingLog | null> {
    const key = toDbId(logId);
    if (key === null) return null;
    const row = await this.prisma.farmingLog.findUnique({ where: { id: key }, include: logInclude });
    return row ? ((await this.toLogs([row]))[0] ?? null) : null;
  }

  async appendFarmingLog(log: FarmingLog): Promise<FarmingLog> {
    const row = await this.prisma.farmingLog.create({
      data: {
        batchId: BigInt(log.batchId),
        activityDate: new Date(log.activityDate),
        activity: log.activity,
        description: log.description ?? null,
        imageIds: log.imageUrls.flatMap((url) => mediaIdFromUrl(url) ?? []),
        enteredBy: BigInt(log.enteredBy.userId),
        supersedesId: log.supersedesId ? BigInt(log.supersedesId) : null,
        createdAt: new Date(log.createdAt),
      },
      include: logInclude,
    });
    return (await this.toLogs([row]))[0]!;
  }

  /** Nhật ký chỉ nối thêm: dòng bị đính chính suy ra từ `supersedes_id` của dòng mới nên không ghi gì ở đây. */
  async markFarmingLogSuperseded(logId: string): Promise<boolean> {
    return (await this.findFarmingLogById(logId)) !== null;
  }
}
