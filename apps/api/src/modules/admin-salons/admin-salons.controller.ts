import { Controller, Get, Patch, Param, Body, Query, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AdminSalonsService } from "./admin-salons.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Admin Salons")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "SUPER_ADMIN")
@Controller("admin/salons")
export class AdminSalonsController {
  constructor(private readonly service: AdminSalonsService) {}

  @Get()
  list(
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.service.list({
      search,
      status,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Patch(":id/suspend")
  suspend(@Param("id") id: string, @Request() req: any) {
    return this.service.suspend(id, req.user.id);
  }

  @Patch(":id/flag")
  flag(@Param("id") id: string, @Body() body: any, @Request() req: any) {
    return this.service.flag(id, req.user.id, body.reason);
  }

  @Patch(":id/release-flag")
  releaseFlag(@Param("id") id: string, @Request() req: any) {
    return this.service.releaseFlag(id, req.user.id);
  }

  @Patch(":id/commission")
  updateCommission(@Param("id") id: string, @Body() body: any, @Request() req: any) {
    return this.service.updateCommission(id, req.user.id, body.rate);
  }
}
