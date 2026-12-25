import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, inPrismaTransaction, nullIfMissing, toDbId, type PrismaClient } from "../../core/prisma";
import type { GoodsReceipt, PurchaseOrder as PurchaseOrderRow } from "../../generated/prisma/client";
import { resetDemoPurchaseOrders } from "./prisma-demo-purchase-orders";
import { ProcurementRepository, type PurchaseOrder } from "./procurement.repository";

@Injectable()
export class PrismaProcurementRepository extends ProcurementRepository implements Resettable {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  reset(): Promise<void> {
    return inPrismaTransaction(this.prisma, resetDemoPurchaseOrders);
  }

  private async hydrate(rows: PurchaseOrderRow[]): Promise<PurchaseOrder[]> {
    if (rows.length === 0) return [];
    const batchIds = [...new Set(rows.map((r) => r.batchId))];
    const supplierIds = [...new Set(rows.map((r) => r.supplierId))];

    const [batches, suppliers, receipts] = await Promise.all([
      this.prisma.batch.findMany({
        where: { id: { in: batchIds } },
        include: { product: true },
      }),
      this.prisma.supplier.findMany({
        where: { id: { in: supplierIds } },
      }),
      this.prisma.goodsReceipt.findMany({
        where: { purchaseOrderId: { in: rows.map((r) => r.id) } },
        orderBy: { inspectedAt: "desc" },
      }),
    ]);

    const batchMap = new Map(batches.map((b) => [b.id.toString(), b]));
    const supplierMap = new Map(suppliers.map((s) => [s.id.toString(), s]));
    const receiptMap = new Map<string, GoodsReceipt>();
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
        deliveryDue: row.deliveryDue.toISOString().slice(0, 10),
        warehouseName: row.warehouseName ?? "Kho trung chuyển Đà Lạt - Farmery",
        status: row.status,
        confirmDeadline: row.confirmDeadline.toISOString(),
        supplierConfirmedAt: row.supplierConfirmedAt?.toISOString() ?? null,
        rejectReason: row.rejectReason,
        note: row.note,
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
              inspectedAt: receipt.inspectedAt.toISOString(),
            }
          : null,
        createdBy: row.createdBy.toString(),
        createdAt: row.createdAt.toISOString(),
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
    const key = toDbId(supplierId);
    if (key === null) return [];
    return this.hydrate(await this.prisma.purchaseOrder.findMany({ where: { supplierId: key }, orderBy: { createdAt: "desc" } }));
  }

  async listByBatch(batchId: string): Promise<PurchaseOrder[]> {
    const key = toDbId(batchId);
    if (key === null) return [];
    return this.hydrate(await this.prisma.purchaseOrder.findMany({ where: { batchId: key } }));
  }

  async findById(id: string): Promise<PurchaseOrder | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const row = await this.prisma.purchaseOrder.findUnique({ where: { id: key } });
    return row ? ((await this.hydrate([row]))[0] ?? null) : null;
  }

  async create(order: Omit<PurchaseOrder, "id" | "code">): Promise<PurchaseOrder> {
    const row = await this.prisma.purchaseOrder.create({
      data: {
        offerId: order.offerId ? BigInt(order.offerId) : null,
        supplierId: BigInt(order.supplierId),
        batchId: BigInt(order.batchId),
        orderedQty: order.orderedQty,
        unitPrice: order.unitPrice,
        deliveryDue: new Date(order.deliveryDue),
        status: order.status,
        confirmDeadline: new Date(order.confirmDeadline),
        supplierConfirmedAt: order.supplierConfirmedAt ? new Date(order.supplierConfirmedAt) : null,
        warehouseName: order.warehouseName,
        note: order.note ?? null,
        rejectReason: order.rejectReason ?? null,
        createdBy: BigInt(order.createdBy),
        createdAt: new Date(order.createdAt),
      },
    });
    return (await this.hydrate([row]))[0]!;
  }

  /** Phiếu nghiệm thu và trạng thái đơn ghi chung một giao dịch: không có đơn thì cũng không có phiếu. */
  async updateStatus(id: string, patch: Partial<PurchaseOrder>): Promise<PurchaseOrder | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const receipt = patch.goodsReceipt;
    const row = await nullIfMissing(
      inPrismaTransaction(this.prisma, async (tx) => {
        const updated = await tx.purchaseOrder.update({
          where: { id: key },
          data: {
            status: patch.status,
            supplierConfirmedAt: patch.supplierConfirmedAt ? new Date(patch.supplierConfirmedAt) : patch.supplierConfirmedAt,
            rejectReason: patch.rejectReason,
          },
        });
        if (receipt) {
          await tx.goodsReceipt.create({
            data: {
              purchaseOrderId: key,
              acceptedQty: receipt.acceptedQty,
              rejectedQty: receipt.rejectedQty,
              shrinkageQty: receipt.shrinkageQty,
              result: receipt.result,
              note: receipt.note ?? null,
              imageIds: [],
              targetHoldingId: receipt.targetHoldingId ? BigInt(receipt.targetHoldingId) : null,
              inspectedBy: BigInt(receipt.inspectedBy),
              inspectedAt: new Date(receipt.inspectedAt),
            },
          });
        }
        return updated;
      }),
    );
    return row ? ((await this.hydrate([row]))[0] ?? null) : null;
  }
}
