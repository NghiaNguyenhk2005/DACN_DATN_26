import { Module } from "@nestjs/common";
import { storageProvider } from "../../core/storage";
import { PrismaCartRepository } from "./prisma-cart.repository";
import { PrismaOrderRepository } from "./prisma-order.repository";
import { CoreModule } from "../../core/core.module";
import { CatalogModule } from "../catalog/catalog.module";
import { IdentityModule } from "../identity/identity.module";
import { InventoryModule } from "../inventory/inventory.module";
import { OperationsModule } from "../operations/operations.module";
import { PaymentModule } from "../payment/payment.module";
import { AdminOrderController, AdminTransferTripController } from "./admin-order.controller";
import { CartRepository } from "./cart.repository";
import { InMemoryCartRepository } from "./in-memory-cart.repository";
import { InMemoryOrderRepository } from "./in-memory-order.repository";
import { OrderRepository } from "./order.repository";
import { RetailController } from "./retail.controller";
import { FulfillmentRepository } from "./fulfillment.repository";
import { RetailService } from "./retail.service";

@Module({
  imports: [CoreModule, CatalogModule, InventoryModule, IdentityModule, PaymentModule, OperationsModule],
  controllers: [RetailController, AdminOrderController, AdminTransferTripController],
  providers: [
    RetailService,
    FulfillmentRepository,
    storageProvider(CartRepository, InMemoryCartRepository, PrismaCartRepository),
    storageProvider(OrderRepository, InMemoryOrderRepository, PrismaOrderRepository),
  ],
  exports: [RetailService],
})
export class RetailModule {}
