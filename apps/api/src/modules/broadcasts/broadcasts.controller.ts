import { Controller, Get, Post, Body, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { BroadcastsService } from "./broadcasts.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Admin Broadcasts")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "SUPER_ADMIN")
@Controller("admin/broadcasts")
export class BroadcastsController {
  constructor(private readonly service: BroadcastsService) {}

  @Get()
  list() { return this.service.list(); }

  @Post()
  create(@Body() body: any, @Request() req: any) {
    return this.service.create(body, req.user.id);
  }
}
