import { Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { ProcurementRepository, type PurchaseOrder } from "./procurement.repository";

const FIRST_PO_ID = 7004;

const fromNow = (days: number) => new Date(Date.now() + days * 86_400_000);
const timeFromNow = (days: number) => fromNow(days).toISOString();
const dateFromNow = (days: number) => fromNow(days).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

// Đơn còn hiệu lực lấy ngày theo lúc nạp dữ liệu mẫu, để không bị quá hạn.
export const seedPurchaseOrders = (): PurchaseOrder[] => [
  {
    id: "7001",
    code: "PO-2026-7001",
    offerId: null,
    supplierId: "101",
    supplierName: "HTX Dâu tây Đà Lạt",
    batchId: "1001",
    batchCode: "DTDL-2610-01",
    productId: "1",
    productName: "Dâu tây Hana Đà Lạt (Hộp 500g)",
    unit: "hộp 500g",
    orderedQty: 60,
    unitPrice: 75000,
    totalAmount: 4500000,
    deliveryDue: "2026-10-22",
    warehouseName: "Kho trung tâm Farmery (TP. Hồ Chí Minh)",
    status: "completed",
    confirmDeadline: "2026-10-20T08:30:00.000Z",
    supplierConfirmedAt: "2026-10-18T10:15:00.000Z",
    rejectReason: null,
    note: "Hàng đạt tiêu chuẩn Brix >= 10. Đã nghiệm thu nhập kho bán lẻ.",
    createdBy: "304",
    createdAt: "2026-10-18T08:30:00.000Z",
  },
  {
    id: "7002",
    code: "PO-2026-7002",
    offerId: null,
    supplierId: "101",
    supplierName: "HTX Dâu tây Đà Lạt",
    batchId: "1002",
    batchCode: "DTNZ-2610-02",
    productId: "2",
    productName: "Dâu tây New Zealand Đà Lạt (Hộp 500g)",
    unit: "hộp 500g",
    orderedQty: 80,
    unitPrice: 85000,
    totalAmount: 6800000,
    deliveryDue: dateFromNow(7),
    warehouseName: "Kho trung tâm Farmery (TP. Hồ Chí Minh)",
    status: "supplier_confirmed",
    confirmDeadline: timeFromNow(-2),
    supplierConfirmedAt: timeFromNow(-3),
    rejectReason: null,
    note: "Đã xác nhận giữ chỗ sản lượng. Vận chuyển xe lạnh chuyên dụng.",
    createdBy: "304",
    createdAt: timeFromNow(-4),
  },
  {
    id: "7003",
    code: "PO-2026-7003",
    offerId: null,
    supplierId: "101",
    supplierName: "HTX Dâu tây Đà Lạt",
    batchId: "1001",
    batchCode: "DTDL-2610-01",
    productId: "1",
    productName: "Dâu tây Hana Đà Lạt (Hộp 500g)",
    unit: "hộp 500g",
    orderedQty: 90,
    unitPrice: 72000,
    totalAmount: 6480000,
    deliveryDue: dateFromNow(12),
    warehouseName: "Kho trung chuyển Đà Lạt - Farmery",
    status: "sent",
    confirmDeadline: timeFromNow(1),
    supplierConfirmedAt: null,
    rejectReason: null,
    note: "Đơn đặt hàng thu mua sản lượng đợt mới. Vui lòng xác nhận giữ chỗ.",
    createdBy: "304",
    createdAt: timeFromNow(-1),
  },
];

@Injectable()
export class InMemoryProcurementRepository extends ProcurementRepository implements Resettable {
  private orders: PurchaseOrder[] = seedPurchaseOrders();
  private nextId = FIRST_PO_ID;

  constructor(registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  reset(): void {
    this.orders = seedPurchaseOrders();
    this.nextId = FIRST_PO_ID;
  }

  async listAll(): Promise<PurchaseOrder[]> {
    return [...this.orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => structuredClone(o));
  }

  async listBySupplier(supplierId: string): Promise<PurchaseOrder[]> {
    return this.orders
      .filter((o) => o.supplierId === supplierId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => structuredClone(o));
  }

  async listByBatch(batchId: string): Promise<PurchaseOrder[]> {
    return this.orders
      .filter((o) => o.batchId === batchId)
      .map((o) => structuredClone(o));
  }

  async findById(id: string): Promise<PurchaseOrder | null> {
    const found = this.orders.find((o) => o.id === id);
    return found ? structuredClone(found) : null;
  }

  async create(order: Omit<PurchaseOrder, "id" | "code">): Promise<PurchaseOrder> {
    const id = String(this.nextId++);
    const created: PurchaseOrder = {
      ...order,
      id,
      code: `PO-2026-${id}`,
    };
    this.orders.unshift(created);
    return structuredClone(created);
  }

  async updateStatus(id: string, patch: Partial<PurchaseOrder>): Promise<PurchaseOrder | null> {
    const idx = this.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    const current = this.orders[idx];
    if (!current) return null;
    const updated: PurchaseOrder = {
      ...current,
      ...patch,
    };
    this.orders[idx] = updated;
    return structuredClone(updated);
  }
}
