import { syncSequence } from "../../core/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { seedPurchaseOrders } from "./in-memory-procurement.repository";

/** Nạp đơn thu mua mẫu; đơn đã có thì giữ nguyên. */
export async function seedDemoPurchaseOrders(tx: Prisma.TransactionClient): Promise<void> {
  await tx.purchaseOrder.createMany({
    skipDuplicates: true,
    data: seedPurchaseOrders().map((o) => ({
      id: BigInt(o.id),
      supplierId: BigInt(o.supplierId),
      batchId: BigInt(o.batchId),
      orderedQty: o.orderedQty,
      unitPrice: o.unitPrice,
      deliveryDue: new Date(o.deliveryDue),
      status: o.status,
      confirmDeadline: new Date(o.confirmDeadline),
      supplierConfirmedAt: o.supplierConfirmedAt ? new Date(o.supplierConfirmedAt) : null,
      warehouseName: o.warehouseName,
      note: o.note,
      createdBy: BigInt(o.createdBy),
      createdAt: new Date(o.createdAt),
    })),
  });
  await syncSequence(tx, "procurement.purchase_orders");
}

/** Đưa đơn thu mua về đúng dữ liệu mẫu (POST /dev/reset). */
export async function resetDemoPurchaseOrders(tx: Prisma.TransactionClient): Promise<void> {
  await tx.goodsReceipt.deleteMany();
  await tx.purchaseOrder.deleteMany();
  await seedDemoPurchaseOrders(tx);
}
