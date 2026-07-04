import { Controller, Get, Patch, Body, Query, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { MerchantDashboardService } from "./merchant-dashboard.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Merchant Dashboard")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("SALON_OWNER")
@Controller("merchant-dashboard")
export class MerchantDashboardController {
  constructor(private readonly service: MerchantDashboardService) {}

  @Get("stats")
  getStats(@Request() req: any) {
    return this.service.getStats(req.user.id);
  }

  @Get("today-schedule")
  getTodaySchedule(@Request() req: any) {
    return this.service.getTodaySchedule(req.user.id);
  }

  @Get("clients")
  getClients(@Request() req: any, @Query("search") search?: string) {
    return this.service.getClients(req.user.id, search);
  }

  @Get("bookings")
  getBookings(@Request() req: any, @Query("status") status?: string) {
    return this.service.getBookings(req.user.id, status);
  }

  @Get("services")
  getServices(@Request() req: any) {
    return this.service.getServices(req.user.id);
  }

  @Get("reviews")
  getReviews(@Request() req: any) {
    return this.service.getReviews(req.user.id);
  }

  @Patch("accepting-bookings")
  toggleAcceptingBookings(@Request() req: any, @Body() body: { value: boolean }) {
    return this.service.toggleAcceptingBookings(req.user.id, body.value);
  }
}
