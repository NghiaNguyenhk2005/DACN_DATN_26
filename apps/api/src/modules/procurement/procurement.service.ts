import { HttpStatus, Injectable } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { Clock } from "../../core/clock";
import { ProblemException } from "../../core/problem";
import { vnClock } from "../../core/vn-time";
import { BatchRepository } from "../catalog/batch.repository";
import { ProductRepository } from "../catalog/product.repository";
import { InventoryService } from "../inventory/inventory.service";
import { SupplierService } from "../supplier/supplier.service";
import { ProcurementRepository, type PurchaseOrder } from "./procurement.repository";

const RESERVED_PO_STATUSES = new Set<string>(["supplier_confirmed", "receiving", "completed"]);

@Injectable()
export class ProcurementService {
  constructor(
    private readonly repo: ProcurementRepository,
    private readonly batches: BatchRepository,
    private readonly products: ProductRepository,
    private readonly inventory: InventoryService,
    private readonly suppliers: SupplierService,
    private readonly clock: Clock,
  ) {}

  private async reservedQuantityForBatch(batchId: string): Promise<number> {
    const existing = await this.repo.listByBatch(batchId);
    return existing
      .filter((po) => RESERVED_PO_STATUSES.has(po.status))
      .reduce((sum, po) => sum + po.orderedQty, 0);
  }

  async listAdminPurchaseOrders(): Promise<PurchaseOrder[]> {
    return this.repo.listAll();
  }

  async listSellerPurchaseOrders(userId: string | undefined): Promise<PurchaseOrder[]> {
    const supplierId = await this.suppliers.requireSupplierId(userId);
    return this.repo.listBySupplier(supplierId);
  }

  async createPurchaseOrder(
    userId: string | undefined,
    input: Schema<"PurchaseOrderInput">,
  ): Promise<PurchaseOrder> {
    const batch = await this.batches.findById(input.batchId);
    if (!batch) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy lô hàng.");
    }
    if (batch.status !== "approved") {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "BATCH_NOT_APPROVED",
        "Chỉ lập đơn thu mua cho lô hàng đã được phê duyệt.",
      );
    }

    const today = vnClock(this.clock.now()).date;
    if (input.deliveryDue < today) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "VALIDATION_FAILED",
        "Ngày hẹn giao không được ở quá khứ.",
      );
    }

    const reserved = await this.reservedQuantityForBatch(batch.id);
    const available = batch.declaredQuantity - reserved;
    if (input.orderedQty > available) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "INSUFFICIENT_BATCH_QUANTITY",
        `Sản lượng khả dụng của lô chỉ còn ${available.toLocaleString("vi-VN")}.`,
      );
    }

    const product = await this.products.findById(batch.productId);
    if (!product) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy sản phẩm của lô.");
    }

    const now = this.clock.now();
    const confirmDeadline = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();

    return this.repo.create({
      offerId: input.offerId ?? null,
      supplierId: product.supplier.id,
      supplierName: product.supplier.displayName,
      batchId: batch.id,
      batchCode: batch.batchCode,
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      orderedQty: input.orderedQty,
      unitPrice: input.unitPrice,
      totalAmount: Math.round(input.orderedQty * input.unitPrice),
      deliveryDue: input.deliveryDue,
      warehouseName: input.warehouseName?.trim() || "Kho trung chuyển Đà Lạt - Farmery",
      status: "sent",
      confirmDeadline,
      supplierConfirmedAt: null,
      rejectReason: null,
      note: input.note?.trim() || null,
      createdBy: userId ?? "304",
      createdAt: now.toISOString(),
    });
  }

  async confirmSellerPurchaseOrder(userId: string | undefined, id: string): Promise<PurchaseOrder> {
    const supplierId = await this.suppliers.requireSupplierId(userId);
    const po = await this.repo.findById(id);
    if (!po) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy đơn thu mua.");
    }
    if (po.supplierId !== supplierId) {
      throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Bạn không có quyền xác nhận đơn thu mua này.");
    }
    if (po.status !== "sent") {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "INVALID_STATE",
        "Chỉ xác nhận được đơn thu mua đang ở trạng thái chờ xác nhận.",
      );
    }

    const batch = await this.batches.findById(po.batchId);
    if (!batch) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy lô hàng của đơn thu mua.");
    }
    const reserved = await this.reservedQuantityForBatch(po.batchId);
    const available = batch.declaredQuantity - reserved;
    if (po.orderedQty > available) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "INSUFFICIENT_BATCH_QUANTITY",
        `Sản lượng khả dụng của lô (${available}) không đủ để giữ chỗ cho đơn này.`,
      );
    }

    const updated = await this.repo.updateStatus(id, {
      status: "supplier_confirmed",
      supplierConfirmedAt: this.clock.now().toISOString(),
    });
    if (!updated) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy đơn thu mua.");
    }
    return updated;
  }

  async rejectSellerPurchaseOrder(
    userId: string | undefined,
    id: string,
    reason?: string,
  ): Promise<PurchaseOrder> {
    const supplierId = await this.suppliers.requireSupplierId(userId);
    const po = await this.repo.findById(id);
    if (!po) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy đơn thu mua.");
    }
    if (po.supplierId !== supplierId) {
      throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Bạn không có quyền từ chối đơn thu mua này.");
    }
    if (po.status !== "sent") {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "INVALID_STATE",
        "Chỉ từ chối được đơn thu mua đang ở trạng thái chờ xác nhận.",
      );
    }

    const updated = await this.repo.updateStatus(id, {
      status: "cancelled",
      rejectReason: reason?.trim() || "Nhà cung cấp từ chối đơn thu mua.",
    });
    if (!updated) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy đơn thu mua.");
    }
    return updated;
  }

  /** Nhân viên kho nghiệm thu đơn thu mua (FR13.2, FR13.3): nhập phần đạt vào dòng tồn và ghi sổ nhập xuất. */
  async receivePurchaseOrder(
    userId: string | undefined,
    id: string,
    input: Schema<"PurchaseOrderReceiptInput">,
  ): Promise<PurchaseOrder> {
    const po = await this.repo.findById(id);
    if (!po) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy đơn thu mua.");
    }
    if (po.status !== "supplier_confirmed") {
      throw new ProblemException(
        HttpStatus.CONFLICT,
        "INVALID_STATE",
        "Chỉ nghiệm thu được đơn thu mua đã được nhà cung cấp xác nhận.",
      );
    }

    const acceptedQty = input.acceptedQty;
    const rejectedQty = input.rejectedQty ?? 0;
    const shrinkageQty = input.shrinkageQty ?? 0;
    if (acceptedQty + rejectedQty + shrinkageQty <= 0 || acceptedQty + rejectedQty + shrinkageQty > po.orderedQty) {
      throw new ProblemException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        "VALIDATION_FAILED",
        `Tổng sản lượng nghiệm thu và từ chối/hao hụt phải lớn hơn 0 và không vượt quá ${po.orderedQty}.`,
      );
    }

    const result: Schema<"GoodsReceipt">["result"] =
      acceptedQty === 0
        ? "rejected"
        : rejectedQty > 0 || shrinkageQty > 0 || acceptedQty < po.orderedQty
          ? "partially_accepted"
          : "accepted";

    let targetHoldingId: string | null = null;
    if (acceptedQty > 0) {
      const [batch, product] = await Promise.all([
        this.batches.findById(po.batchId),
        this.products.findById(po.productId),
      ]);
      if (!batch || !product) {
        throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy thông tin lô hoặc sản phẩm.");
      }
      targetHoldingId = await this.inventory.receiveFromProcurement({
        batchId: batch.id,
        batchCode: batch.batchCode,
        productId: product.id,
        listingId: product.listing?.id ?? product.id,
        productName: product.name,
        saleUnit: product.unit,
        quantity: acceptedQty,
        harvestDate: batch.harvestDate,
        bestBefore: batch.bestBefore,
        sourceId: po.id,
        reason: input.note?.trim() || `Nghiệm thu đơn thu mua ${po.code}`,
      });
    }

    const receipt: Schema<"GoodsReceipt"> = {
      id: String(80000 + Number(po.id)),
      acceptedQty,
      rejectedQty,
      shrinkageQty,
      result,
      targetHoldingId,
      note: input.note?.trim() || null,
      inspectedBy: userId ?? "303",
      inspectedAt: this.clock.now().toISOString(),
    };

    const updated = await this.repo.updateStatus(id, {
      status: "completed",
      goodsReceipt: receipt,
    });
    if (!updated) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy đơn thu mua.");
    }
    return updated;
  }
}
