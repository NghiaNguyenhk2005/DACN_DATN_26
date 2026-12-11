import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { CurrentUser } from "../../core/current-user.decorator";
import type { AuthUser } from "../../core/token.service";
import { RetailService, type OrderPage } from "./retail.service";

// Giám sát và vận hành đơn lẻ (FR10.3). Thuộc nhóm Operations trong hợp đồng, nhưng dữ liệu đơn là của retail.
@Controller("admin/orders")
export class AdminOrderController {
  constructor(private readonly retail: RetailService) {}

  @Get()
  listOrders(
    @Query("status") status?: Schema<"OrderStatus">,
    @Query("q") query?: string,
    @Query("cursor") cursor?: string,
    @Query("limit") limit?: string,
  ): Promise<OrderPage> {
    const parsed = limit === undefined || limit === "" ? undefined : Number(limit);
    return this.retail.listOrders(status, cursor, parsed === undefined || Number.isNaN(parsed) ? undefined : parsed, query);
  }

  @Get(":orderId")
  getOrder(@Param("orderId") orderId: string): Promise<Schema<"OrderDetail">> {
    return this.retail.getOrder(orderId);
  }

  @Post(":orderId/return-request/resolve")
  @HttpCode(HttpStatus.OK)
  resolveReturn(
    @CurrentUser() user: AuthUser, @Param("orderId") orderId: string, @Body() body: { decision: Schema<"RetailReturnDecision"> },
  ): Promise<Schema<"OrderDetail">> {
    return this.retail.resolveReturn(user.id, orderId, body.decision);
  }

  @Post(":orderId/advance")
  @HttpCode(HttpStatus.OK)
  advance(
    @CurrentUser() user: AuthUser,
    @Param("orderId") orderId: string,
    @Body() body: { note?: string; expectedStatus: Schema<"OrderStatus"> },
  ): Promise<Schema<"OrderDetail">> {
    return this.retail.advanceOrder(orderId, user.roles, body.expectedStatus, body.note);
  }
}

@Controller("admin/transfer-trips")
export class AdminTransferTripController {
  constructor(private readonly retail: RetailService) {}

  @Get()
  listTrips(): Promise<Schema<"RetailTransferTrip">[]> {
    return this.retail.listTransferTrips();
  }

  @Post()
  depart(@CurrentUser() user: AuthUser, @Body() body: Schema<"RetailTransferTripInput">): Promise<Schema<"RetailTransferTrip">> {
    return this.retail.departTransferTrip(user.id, body.orderIds);
  }

  @Post(":tripId/handover")
  @HttpCode(HttpStatus.OK)
  handover(@Param("tripId") tripId: string): Promise<Schema<"RetailTransferTrip">> {
    return this.retail.handoverTransferTrip(tripId);
  }
}
