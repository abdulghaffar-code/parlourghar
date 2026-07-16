import { Controller, Get, Patch, Param, Query, UseGuards, Request, Res } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { AdminClientsService } from "./admin-clients.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { Response } from "express";

@ApiTags("Admin Clients")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "SUPER_ADMIN")
@Controller("admin/clients")
export class AdminClientsController {
  constructor(private readonly service: AdminClientsService) {}

  @Get()
  list(
    @Query("search") search?: string,
    @Query("standing") standing?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.service.list({
      search,
      standing,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get("export")
  async exportCsv(@Res() res: Response) {
    const csv = await this.service.exportCsv();
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=clients.csv");
    res.send(csv);
  }

  @Patch(":id/suspend")
  suspend(@Param("id") id: string, @Request() req: any) {
    return this.service.suspend(id, req.user.id);
  }

  @Patch(":id/reactivate")
  reactivate(@Param("id") id: string, @Request() req: any) {
    return this.service.reactivate(id, req.user.id);
  }
}
