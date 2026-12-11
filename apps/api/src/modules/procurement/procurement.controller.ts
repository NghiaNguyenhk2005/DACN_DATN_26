import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { CurrentUser } from "../../core/current-user.decorator";
import type { AuthUser } from "../../core/token.service";
import type { PurchaseOrder } from "./procurement.repository";
import { ProcurementService } from "./procurement.service";

@Controller()
export class ProcurementController {
  constructor(private readonly procurement: ProcurementService) {}

  @Get("seller/purchase-orders")
  listSellerPurchaseOrders(@CurrentUser() user?: AuthUser): Promise<PurchaseOrder[]> {
    return this.procurement.listSellerPurchaseOrders(user?.id);
  }

  @Post("seller/purchase-orders/:id/confirm")
  @HttpCode(HttpStatus.OK)
  confirmSellerPurchaseOrder(
    @Param("id") id: string,
    @CurrentUser() user?: AuthUser,
  ): Promise<PurchaseOrder> {
    return this.procurement.confirmSellerPurchaseOrder(user?.id, id);
  }

  @Post("seller/purchase-orders/:id/reject")
  @HttpCode(HttpStatus.OK)
  rejectSellerPurchaseOrder(
    @Param("id") id: string,
    @Body() body?: { reason?: string },
    @CurrentUser() user?: AuthUser,
  ): Promise<PurchaseOrder> {
    return this.procurement.rejectSellerPurchaseOrder(user?.id, id, body?.reason);
  }

  @Get("admin/purchase-orders")
  listAdminPurchaseOrders(): Promise<PurchaseOrder[]> {
    return this.procurement.listAdminPurchaseOrders();
  }

  @Post("admin/purchase-orders")
  @HttpCode(HttpStatus.CREATED)
  createPurchaseOrder(
    @Body() body: Schema<"PurchaseOrderInput">,
    @CurrentUser() user?: AuthUser,
  ): Promise<PurchaseOrder> {
    return this.procurement.createPurchaseOrder(user?.id, body);
  }

  @Post("admin/purchase-orders/:id/receive")
  @HttpCode(HttpStatus.OK)
  receivePurchaseOrder(
    @Param("id") id: string,
    @Body() body: Schema<"PurchaseOrderReceiptInput">,
    @CurrentUser() user?: AuthUser,
  ): Promise<PurchaseOrder> {
    return this.procurement.receivePurchaseOrder(user?.id, id, body);
  }
}
