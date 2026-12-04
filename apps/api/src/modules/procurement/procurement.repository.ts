import type { Schema } from "@farmery/contract";

export type PurchaseOrder = Schema<"PurchaseOrder">;
export type PurchaseOrderStatus = Schema<"PurchaseOrderStatus">;

export abstract class ProcurementRepository {
  abstract listAll(): Promise<PurchaseOrder[]>;
  abstract listBySupplier(supplierId: string): Promise<PurchaseOrder[]>;
  abstract listByBatch(batchId: string): Promise<PurchaseOrder[]>;
  abstract findById(id: string): Promise<PurchaseOrder | null>;
  abstract create(order: Omit<PurchaseOrder, "id" | "code">): Promise<PurchaseOrder>;
  abstract updateStatus(id: string, patch: Partial<PurchaseOrder>): Promise<PurchaseOrder | null>;
}
