import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AdminFinancialsService } from "./admin-financials.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Admin Financials")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "SUPER_ADMIN")
@Controller("admin/financials")
export class AdminFinancialsController {
  constructor(private readonly service: AdminFinancialsService) {}

  @Get("summary")
  getSummary() { return this.service.getSummary(); }

  @Get("commissions")
  getCommissions() { return this.service.getCommissions(); }
}
