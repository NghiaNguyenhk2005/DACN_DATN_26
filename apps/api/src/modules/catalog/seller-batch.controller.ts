import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { CatalogService } from "./catalog.service";
import { CurrentUser } from "../../core/current-user.decorator";
import type { AuthUser } from "../../core/token.service";
import type { Batch, FarmingLog } from "./batch.repository";

@Controller()
export class SellerBatchController {
  constructor(private readonly catalog: CatalogService) {}

  @Get("seller/products")
  listSellerProducts(@CurrentUser() user?: AuthUser): Promise<Schema<"SellerProduct">[]> {
    return this.catalog.listSellerProducts(user);
  }

  @Post("seller/products")
  createSellerProduct(
    @Body() body: Schema<"ProductInput">,
    @CurrentUser() user?: AuthUser,
  ): Promise<Schema<"SellerProduct">> {
    return this.catalog.createSellerProduct(user, body);
  }

  @Patch("seller/products/:productId")
  updateSellerProduct(
    @Param("productId") productId: string,
    @Body() body: Schema<"ProductUpdateInput">,
    @CurrentUser() user?: AuthUser,
  ): Promise<Schema<"SellerProduct">> {
    return this.catalog.updateSellerProduct(user, productId, body);
  }

  @Get("seller/batches")
  listSellerBatches(
    @Query("productId") productId?: string,
    @Query("status") status?: Schema<"ReviewStatus">,
    @CurrentUser() user?: AuthUser,
  ): Promise<Batch[]> {
    return this.catalog.listSellerBatches({ productId, status }, user);
  }

  @Post("seller/batches")
  createBatch(
    @Body() body: Schema<"BatchInput">,
    @CurrentUser() user?: AuthUser,
  ): Promise<Batch> {
    return this.catalog.createBatch(body, user);
  }

  @Get("seller/batches/:batchId")
  getSellerBatch(
    @Param("batchId") batchId: string,
    @CurrentUser() user?: AuthUser,
  ): Promise<Batch> {
    return this.catalog.getSellerBatch(batchId, user);
  }

  @Patch("seller/batches/:batchId")
  updateSellerBatch(
    @Param("batchId") batchId: string,
    @Body() body: Schema<"BatchUpdateInput">,
    @CurrentUser() user?: AuthUser,
  ): Promise<Batch> {
    return this.catalog.updateSellerBatch(user, batchId, body);
  }

  @Post("seller/batches/:batchId/withdraw")
  @HttpCode(HttpStatus.OK)
  withdrawSellerBatch(
    @Param("batchId") batchId: string,
    @CurrentUser() user?: AuthUser,
  ): Promise<Batch> {
    return this.catalog.withdrawSellerBatch(user, batchId);
  }

  @Post("admin/batches/:batchId/recall")
  @HttpCode(HttpStatus.OK)
  recallBatch(
    @Param("batchId") batchId: string,
    @Body() body: { reason: string },
  ): Promise<Batch> {
    return this.catalog.recallBatch(batchId, body.reason);
  }

  @Get("seller/batches/:batchId/logs")
  listFarmingLogs(
    @Param("batchId") batchId: string,
    @CurrentUser() user?: AuthUser,
  ): Promise<FarmingLog[]> {
    return this.catalog.listFarmingLogs(batchId, user);
  }

  @Post("seller/batches/:batchId/logs")
  appendFarmingLog(
    @Param("batchId") batchId: string,
    @Body() body: Schema<"FarmingLogInput">,
    @CurrentUser() user?: AuthUser,
  ): Promise<FarmingLog> {
    return this.catalog.appendFarmingLog(batchId, body, user);
  }
}
