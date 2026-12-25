import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { CurrentUser } from "../../core/current-user.decorator";
import type { AuthUser } from "../../core/token.service";
import { EngagementService } from "./engagement.service";

@Controller()
export class EngagementController {
  constructor(private readonly engagement: EngagementService) {}

  @Get("products/:productId/reviews")
  listProductReviews(
    @Param("productId") productId: string, @Query("cursor") cursor?: string, @Query("limit") limit?: number,
  ): Promise<Schema<"ProductReviews">> {
    return this.engagement.listProductReviews(productId, Number(cursor ?? 0), Number(limit ?? 20));
  }

  @Get("orders/:orderId/reviews")
  listOrderReviews(@CurrentUser() user: AuthUser, @Param("orderId") orderId: string): Promise<Schema<"OrderReview">[]> {
    return this.engagement.listOrderReviews(user.id, orderId);
  }

  @Post("orders/:orderId/reviews")
  createReview(
    @CurrentUser() user: AuthUser, @Param("orderId") orderId: string, @Body() body: Schema<"ReviewInput">,
  ): Promise<Schema<"OrderReview">> {
    return this.engagement.createReview(user.id, orderId, body);
  }
}
