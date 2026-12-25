import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, Post, Put } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { CurrentUser } from "../../core/current-user.decorator";
import type { AuthUser } from "../../core/token.service";
import { IdentityService, type LoginResult } from "./identity.service";

@Controller()
export class IdentityController {
  constructor(private readonly identity: IdentityService) {}

  @Post("auth/otp")
  @HttpCode(HttpStatus.OK)
  requestOtp(@Body() body: { email: string }): Promise<{ challengeId: string; expiresAt: string; devCode?: string }> {
    return this.identity.requestOtp(body.email);
  }

  @Post("auth/login")
  @HttpCode(HttpStatus.OK)
  login(@Body() body: { challengeId: string; code: string; totpCode?: string }): Promise<LoginResult> {
    return this.identity.login(body.challengeId, body.code, body.totpCode);
  }

  @Post("auth/register")
  @HttpCode(HttpStatus.CREATED)
  register(@Body() body: { challengeId: string; code: string; displayName: string }): Promise<LoginResult> {
    return this.identity.register(body.challengeId, body.code, body.displayName);
  }

  @Post("auth/totp/setup")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  setupTotp(@Body() body: { challengeId: string; code: string }): Promise<{ provisioningUri: string }> {
    return this.identity.setupTotp(body.challengeId, body.code);
  }

  @Post("me/totp/setup")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  setupMyTotp(@CurrentUser() user: AuthUser, @Body() body: { challengeId: string; code: string }): Promise<{ provisioningUri: string }> {
    return this.identity.setupMyTotp(user.id, body.challengeId, body.code);
  }

  @Post("me/totp/confirm")
  @HttpCode(HttpStatus.NO_CONTENT)
  confirmMyTotp(@CurrentUser() user: AuthUser, @Body() body: { code: string }): Promise<void> {
    return this.identity.confirmMyTotp(user.id, body.code);
  }

  @Delete("me/totp")
  @HttpCode(HttpStatus.NO_CONTENT)
  disableMyTotp(@CurrentUser() user: AuthUser, @Body() body: { code: string }): Promise<void> {
    return this.identity.disableMyTotp(user.id, body.code);
  }

  @Get("me")
  getMe(@CurrentUser() user?: AuthUser): Promise<Schema<"Me">> {
    return this.identity.getMe(user?.id);
  }

  @Get("me/addresses")
  listAddresses(@CurrentUser() user: AuthUser): Promise<Schema<"Address">[]> {
    return this.identity.listAddresses(user.id);
  }

  @Post("me/addresses")
  createAddress(@CurrentUser() user: AuthUser, @Body() body: Schema<"AddressInput">): Promise<Schema<"Address">> {
    return this.identity.createAddress(user.id, body);
  }

  @Put("me/addresses/:addressId")
  updateAddress(
    @CurrentUser() user: AuthUser, @Param("addressId") id: string, @Body() body: Schema<"AddressInput">,
  ): Promise<Schema<"Address">> {
    return this.identity.updateAddress(user.id, id, body);
  }

  @Delete("me/addresses/:addressId")
  @HttpCode(HttpStatus.NO_CONTENT)
  removeAddress(@CurrentUser() user: AuthUser, @Param("addressId") id: string): Promise<void> {
    return this.identity.removeAddress(user.id, id);
  }
}
