import { Controller, Get, Put, Patch, Body, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { PayoutsService } from "./payouts.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Payouts")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("SALON_OWNER")
@Controller("payouts")
export class PayoutsController {
  constructor(private readonly service: PayoutsService) {}

  @Get("settings")
  getSettings(@Request() req: any) {
    return this.service.getSettings(req.user.id);
  }

  @Put("settings")
  updateSettings(@Request() req: any, @Body() body: { codEnabled?: boolean; bankName?: string; accountNumber?: string }) {
    return this.service.updateSettings(req.user.id, body);
  }

  @Get("alerts")
  getAlerts(@Request() req: any) {
    return this.service.getAlerts(req.user.id);
  }

  @Patch("alerts/read")
  markAlertsRead(@Request() req: any) {
    return this.service.markAlertsRead(req.user.id);
  }

  @Patch("emergency-shutdown")
  toggleEmergencyShutdown(@Request() req: any, @Body() body: { value: boolean }) {
    return this.service.toggleEmergencyShutdown(req.user.id, body.value);
  }
}
