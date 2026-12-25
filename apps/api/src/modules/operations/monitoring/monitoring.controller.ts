import { Controller, Get, HttpCode, Param, Post } from "@nestjs/common";
import type { Schema } from "@farmery/contract";
import { CurrentUser } from "../../../core/current-user.decorator";
import type { AuthUser } from "../../../core/token.service";
import { MonitoringService } from "./monitoring.service";

@Controller("admin/monitoring")
export class MonitoringController {
  constructor(private readonly monitoring: MonitoringService) {}

  @Get()
  board(@CurrentUser() user: AuthUser): Promise<Schema<"MonitoringBoard">> {
    return this.monitoring.board(user.roles);
  }

  @Post("alerts/:alertId/acknowledge")
  @HttpCode(204)
  acknowledge(@Param("alertId") alertId: string, @CurrentUser() user: AuthUser): Promise<void> {
    return this.monitoring.acknowledge(alertId, user.id);
  }
}
