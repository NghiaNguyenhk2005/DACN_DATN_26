/* eslint-disable @typescript-eslint/no-explicit-any */
import { Inject, Injectable } from "@nestjs/common";
import { PRISMA_CLIENT, type PrismaClient } from "../../core/prisma";
import { ProcurementRepository, type PurchaseOrder } from "./procurement.repository";

@Injectable()
export class PrismaProcurementRepository extends ProcurementRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient) {
    super();
  }

  private async hydrate(rows: any[]): Promise<PurchaseOrder[]> {
    if (rows.length === 0) return [];
    const batchIds = [...new Set(rows.map((r) => BigInt(r.batchId)))];
    const supplierIds = [...new Set(rows.map((r) => BigInt(r.supplierId)))];

    const [batches, suppliers, receipts] = await Promise.all([
      this.prisma.batch.findMany({
        where: { id: { in: batchIds } },
        include: { product: true },
      }),
      this.prisma.supplier.findMany({
        where: { id: { in: supplierIds } },
      }),
      this.prisma.goodsReceipt.findMany({
        where: { purchaseOrderId: { in: rows.map((r) => BigInt(r.id)) } },
        orderBy: { inspectedAt: "desc" },
      }),
    ]);

    const batchMap = new Map(batches.map((b: any) => [b.id.toString(), b]));
    const supplierMap = new Map(suppliers.map((s: any) => [s.id.toString(), s]));
    const receiptMap = new Map<string, any>();
    for (const r of receipts) {
      const key = r.purchaseOrderId.toString();
      if (!receiptMap.has(key)) receiptMap.set(key, r);
    }

    return rows.map((row) => {
      const id = row.id.toString();
      const batch = batchMap.get(row.batchId.toString());
      const supplier = supplierMap.get(row.supplierId.toString());
      const receipt = receiptMap.get(id);
      const orderedQty = Number(row.orderedQty);
      const unitPrice = Math.round(Number(row.unitPrice));

      return {
        id,
        code: `PO-2026-${id}`,
        offerId: row.offerId ? row.offerId.toString() : null,
        supplierId: row.supplierId.toString(),
        supplierName: supplier?.displayName ?? "Nhà cung cấp",
        batchId: row.batchId.toString(),
        batchCode: batch?.batchCode ?? `LO-${row.batchId.toString()}`,
        productId: batch?.productId ? batch.productId.toString() : "1",
        productName: batch?.product?.name ?? "Nông sản",
        unit: batch?.product?.unit ?? "kg",
        orderedQty,
        unitPrice,
        totalAmount: Math.round(orderedQty * unitPrice),
        deliveryDue: row.deliveryDue instanceof Date ? row.deliveryDue.toISOString().slice(0, 10) : String(row.deliveryDue),
        warehouseName: "Kho trung chuyển Đà Lạt - Farmery",
        status: row.status,
        confirmDeadline: row.confirmDeadline instanceof Date ? row.confirmDeadline.toISOString() : new Date().toISOString(),
        supplierConfirmedAt: row.supplierConfirmedAt instanceof Date ? row.supplierConfirmedAt.toISOString() : null,
        rejectReason: null,
        note: null,
        goodsReceipt: receipt
          ? {
              id: receipt.id.toString(),
              acceptedQty: Number(receipt.acceptedQty),
              rejectedQty: Number(receipt.rejectedQty),
              shrinkageQty: Number(receipt.shrinkageQty),
              result: receipt.result,
              targetHoldingId: receipt.targetHoldingId ? receipt.targetHoldingId.toString() : null,
              note: receipt.note ?? null,
              inspectedBy: receipt.inspectedBy.toString(),
              inspectedAt: receipt.inspectedAt instanceof Date ? receipt.inspectedAt.toISOString() : new Date().toISOString(),
            }
          : null,
        createdBy: row.createdBy.toString(),
        createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : new Date().toISOString(),
      };
    });
  }

  async listAll(): Promise<PurchaseOrder[]> {
    const rows = await this.prisma.purchaseOrder.findMany({
      orderBy: { createdAt: "desc" },
    });
    return this.hydrate(rows);
  }

  async listBySupplier(supplierId: string): Promise<PurchaseOrder[]> {
    const rows = await this.prisma.purchaseOrder.findMany({
      where: { supplierId: BigInt(supplierId) },
      orderBy: { createdAt: "desc" },
    });
    return this.hydrate(rows);
  }

  async listByBatch(batchId: string): Promise<PurchaseOrder[]> {
    const rows = await this.prisma.purchaseOrder.findMany({
      where: { batchId: BigInt(batchId) },
    });
    return this.hydrate(rows);
  }

  async findById(id: string): Promise<PurchaseOrder | null> {
    try {
      const row = await this.prisma.purchaseOrder.findUnique({
        where: { id: BigInt(id) },
      });
      if (!row) return null;
      const hydrated = await this.hydrate([row]);
      return hydrated[0] ?? null;
    } catch {
      return null;
    }
  }

  async create(order: Omit<PurchaseOrder, "id" | "code">): Promise<PurchaseOrder> {
    const created = await this.prisma.purchaseOrder.create({
      data: {
        offerId: order.offerId ? BigInt(order.offerId) : null,
        supplierId: BigInt(order.supplierId),
        batchId: BigInt(order.batchId),
        orderedQty: order.orderedQty,
        unitPrice: order.unitPrice,
        deliveryDue: new Date(order.deliveryDue),
        status: order.status as any,
        confirmDeadline: new Date(order.confirmDeadline),
        supplierConfirmedAt: order.supplierConfirmedAt ? new Date(order.supplierConfirmedAt) : null,
        createdBy: BigInt(order.createdBy),
      },
    });
    const hydrated = await this.hydrate([created]);
    const result = hydrated[0];
    if (!result) throw new Error("Failed to hydrate created purchase order");
    return {
      ...result,
      warehouseName: order.warehouseName,
      note: order.note ?? null,
    };
  }

  async updateStatus(id: string, patch: Partial<PurchaseOrder>): Promise<PurchaseOrder | null> {
    try {
      const data: any = {};
      if (patch.status !== undefined) data.status = patch.status;
      if (patch.supplierConfirmedAt !== undefined) {
        data.supplierConfirmedAt = patch.supplierConfirmedAt ? new Date(patch.supplierConfirmedAt) : null;
      }

      if (patch.goodsReceipt) {
        await this.prisma.goodsReceipt.create({
          data: {
            purchaseOrderId: BigInt(id),
            acceptedQty: patch.goodsReceipt.acceptedQty,
            rejectedQty: patch.goodsReceipt.rejectedQty,
            shrinkageQty: patch.goodsReceipt.shrinkageQty,
            result: patch.goodsReceipt.result as any,
            note: patch.goodsReceipt.note ?? null,
            imageIds: [],
            targetHoldingId: patch.goodsReceipt.targetHoldingId ? BigInt(patch.goodsReceipt.targetHoldingId) : null,
            inspectedBy: BigInt(patch.goodsReceipt.inspectedBy),
            inspectedAt: new Date(patch.goodsReceipt.inspectedAt),
          },
        });
      }

      const updated = await this.prisma.purchaseOrder.update({
        where: { id: BigInt(id) },
        data,
      });
      const hydrated = await this.hydrate([updated]);
      const result = hydrated[0];
      if (!result) return null;
      return {
        ...result,
        rejectReason: patch.rejectReason ?? result.rejectReason,
      };
    } catch {
      return null;
    }
  }
}
