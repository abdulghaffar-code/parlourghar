import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AdminDashboardService } from "./admin-dashboard.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Admin Dashboard")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "SUPER_ADMIN")
@Controller("admin/dashboard")
export class AdminDashboardController {
  constructor(private readonly service: AdminDashboardService) {}

  @Get("stats")
  getStats() { return this.service.getStats(); }

  @Get("weekly-velocity")
  getWeeklyVelocity() { return this.service.getWeeklyVelocity(); }

  @Get("top-locations")
  getTopLocations() { return this.service.getTopLocations(); }

  @Get("recent-events")
  getRecentEvents() { return this.service.getRecentEvents(); }
}
