import { Controller, Get, Post, Patch, Param, Body, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { DisputesService } from "./disputes.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Admin Disputes")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "SUPER_ADMIN")
@Controller("admin/disputes")
export class DisputesController {
  constructor(private readonly service: DisputesService) {}

  @Get()
  list() { return this.service.list(); }

  @Get(":id")
  getOne(@Param("id") id: string) { return this.service.getOne(id); }

  @Post()
  create(@Body() body: any) { return this.service.create(body); }

  @Post(":id/messages")
  addMessage(@Param("id") id: string, @Body() body: any) {
    return this.service.addMessage(id, body.message, body.senderType);
  }

  @Patch(":id/resolve")
  resolve(@Param("id") id: string, @Body() body: any, @Request() req: any) {
    return this.service.resolve(id, body.action, req.user.id);
  }
}
