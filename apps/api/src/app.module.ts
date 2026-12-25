import { Module } from "@nestjs/common";
import { CoreModule } from "./core/core.module";
import { IntegrationsModule } from "./integrations/integrations.module";
import { BUSINESS_MODULES } from "./modules";
import { MonitoringModule } from "./modules/operations/monitoring/monitoring.module";
import { SystemModule } from "./system/system.module";

@Module({
  imports: [CoreModule, IntegrationsModule, SystemModule, ...BUSINESS_MODULES, MonitoringModule],
})
export class AppModule {}
