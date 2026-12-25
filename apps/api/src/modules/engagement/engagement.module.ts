import { Module } from "@nestjs/common";
import { CoreModule } from "../../core/core.module";
import { storageProvider } from "../../core/storage";
import { CatalogModule } from "../catalog/catalog.module";
import { IdentityModule } from "../identity/identity.module";
import { RetailModule } from "../retail/retail.module";
import { EngagementController } from "./engagement.controller";
import { EngagementService } from "./engagement.service";
import { InMemoryReviewRepository } from "./in-memory-review.repository";
import { PrismaReviewRepository } from "./prisma-review.repository";
import { ReviewRepository } from "./review.repository";

@Module({
  imports: [CoreModule, CatalogModule, IdentityModule, RetailModule],
  controllers: [EngagementController],
  providers: [EngagementService, storageProvider(ReviewRepository, InMemoryReviewRepository, PrismaReviewRepository)],
})
export class EngagementModule {}
