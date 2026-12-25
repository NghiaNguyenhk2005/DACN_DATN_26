import { Module } from "@nestjs/common";
import { CoreModule } from "../../../core/core.module";
import { storageProvider } from "../../../core/storage";
import { CatalogModule } from "../../catalog/catalog.module";
import { InventoryModule } from "../../inventory/inventory.module";
import { RetailModule } from "../../retail/retail.module";
import { OperationsModule } from "../operations.module";
import { InMemoryOrderAlertRepository } from "./in-memory-order-alert.repository";
import { MonitoringController } from "./monitoring.controller";
import { MonitoringService } from "./monitoring.service";
import { OrderAlertRepository } from "./order-alert.repository";
import { PrismaOrderAlertRepository } from "./prisma-order-alert.repository";

// Tách khỏi OperationsModule vì retail đã phụ thuộc operations (cấu hình); bảng giám sát đọc ngược từ retail.
@Module({
  imports: [CoreModule, CatalogModule, InventoryModule, RetailModule, OperationsModule],
  controllers: [MonitoringController],
  providers: [
    MonitoringService,
    storageProvider(OrderAlertRepository, InMemoryOrderAlertRepository, PrismaOrderAlertRepository),
  ],
})
export class MonitoringModule {}
