import { Controller, Get, Patch, Param, Body, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { ApprovalsService } from "./approvals.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Admin Approvals")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "SUPER_ADMIN")
@Controller("admin/approvals")
export class ApprovalsController {
  constructor(private readonly service: ApprovalsService) {}

  @Get()
  listPending() { return this.service.listPending(); }

  @Get(":id")
  getOne(@Param("id") id: string) { return this.service.getOne(id); }

  @Patch(":id/approve")
  approve(@Param("id") id: string, @Request() req: any) {
    return this.service.approve(id, req.user.id);
  }

  @Patch(":id/reject")
  reject(@Param("id") id: string, @Body() body: any, @Request() req: any) {
    return this.service.reject(id, req.user.id, body.note);
  }
}
