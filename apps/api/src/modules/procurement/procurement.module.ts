import { Module } from "@nestjs/common";
import { CoreModule } from "../../core/core.module";
import { storageProvider } from "../../core/storage";
import { CatalogModule } from "../catalog/catalog.module";
import { InventoryModule } from "../inventory/inventory.module";
import { SupplierModule } from "../supplier/supplier.module";
import { InMemoryProcurementRepository } from "./in-memory-procurement.repository";
import { PrismaProcurementRepository } from "./prisma-procurement.repository";
import { ProcurementController } from "./procurement.controller";
import { ProcurementRepository } from "./procurement.repository";
import { ProcurementService } from "./procurement.service";

@Module({
  imports: [CoreModule, CatalogModule, InventoryModule, SupplierModule],
  controllers: [ProcurementController],
  providers: [
    ProcurementService,
    storageProvider(ProcurementRepository, InMemoryProcurementRepository, PrismaProcurementRepository),
  ],
  exports: [ProcurementService],
})
export class ProcurementModule {}
