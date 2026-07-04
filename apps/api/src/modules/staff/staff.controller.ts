import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { StaffService } from "./staff.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Staff")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("SALON_OWNER")
@Controller("staff")
export class StaffController {
  constructor(private readonly service: StaffService) {}

  @Get()
  list(@Request() req: any) {
    return this.service.list(req.user.id);
  }

  @Post()
  create(@Request() req: any, @Body() body: { name: string; speciality?: string; imageUrl?: string }) {
    return this.service.create(req.user.id, body);
  }

  @Patch(":id")
  update(
    @Request() req: any,
    @Param("id") id: string,
    @Body() body: { name?: string; speciality?: string; imageUrl?: string; status?: string },
  ) {
    return this.service.update(req.user.id, id, body);
  }

  @Delete(":id")
  remove(@Request() req: any, @Param("id") id: string) {
    return this.service.remove(req.user.id, id);
  }

  @Get("schedule")
  getSchedule(@Request() req: any) {
    return this.service.getSchedule(req.user.id);
  }
}
