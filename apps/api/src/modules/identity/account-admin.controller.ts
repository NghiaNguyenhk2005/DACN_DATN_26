import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { CurrentUser } from "../../core/current-user.decorator";
import type { AuthUser } from "../../core/token.service";
import { AccountAdminService, type AccountPage } from "./account-admin.service";

@Controller("admin/users")
export class AccountAdminController {
  constructor(private readonly accounts: AccountAdminService) {}

  @Get()
  list(
    @Query("q") q?: string,
    @Query("status") status?: Schema<"AccountStatus">,
    @Query("cursor") cursor?: string,
    @Query("limit") limit?: number,
  ): Promise<AccountPage> {
    return this.accounts.list({ q, status, offset: Number(cursor ?? 0), limit: Number(limit ?? 20) });
  }

  @Post(":userId/lock")
  @HttpCode(HttpStatus.OK)
  lock(
    @CurrentUser() actor: AuthUser, @Param("userId") userId: string, @Body() body: Schema<"AccountLockInput">,
  ): Promise<Schema<"AccountAdmin">> {
    return this.accounts.lock(actor.id, userId, body.reason);
  }

  @Post(":userId/unlock")
  @HttpCode(HttpStatus.OK)
  unlock(
    @CurrentUser() actor: AuthUser, @Param("userId") userId: string, @Body() body: Schema<"AccountLockInput">,
  ): Promise<Schema<"AccountAdmin">> {
    return this.accounts.unlock(actor.id, userId, body.reason);
  }
}
