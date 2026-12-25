import { Module } from "@nestjs/common";
import { CoreModule } from "../../core/core.module";
import { storageProvider } from "../../core/storage";
import { AccountAdminController } from "./account-admin.controller";
import { AccountAdminService } from "./account-admin.service";
import { AccountRepository } from "./account.repository";
import { AddressRepository } from "./address.repository";
import { IdentityController } from "./identity.controller";
import { IdentityService } from "./identity.service";
import { InMemoryAccountRepository } from "./in-memory-account.repository";
import { InMemoryAddressRepository } from "./in-memory-address.repository";
import { PrismaAccountRepository } from "./prisma-account.repository";
import { PrismaAddressRepository } from "./prisma-address.repository";

@Module({
  imports: [CoreModule],
  controllers: [IdentityController, AccountAdminController],
  providers: [
    IdentityService,
    AccountAdminService,
    storageProvider(AccountRepository, InMemoryAccountRepository, PrismaAccountRepository),
    storageProvider(AddressRepository, InMemoryAddressRepository, PrismaAddressRepository),
  ],
  exports: [IdentityService],
})
export class IdentityModule {}
