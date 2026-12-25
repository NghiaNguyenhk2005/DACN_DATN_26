import { Module } from "@nestjs/common";
import { CoreModule } from "../../core/core.module";
import { storageProvider } from "../../core/storage";
import { CatalogModule } from "../catalog/catalog.module";
import { IdentityModule } from "../identity/identity.module";
import { InMemoryNotificationRepository } from "./in-memory-notification.repository";
import { NotificationController } from "./notification.controller";
import { NotificationListener } from "./notification.listener";
import { NotificationRepository } from "./notification.repository";
import { NotificationService } from "./notification.service";
import { PrismaNotificationRepository } from "./prisma-notification.repository";

@Module({
  imports: [CoreModule, IdentityModule, CatalogModule],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    NotificationListener,
    storageProvider(NotificationRepository, InMemoryNotificationRepository, PrismaNotificationRepository),
  ],
})
export class NotificationModule {}
