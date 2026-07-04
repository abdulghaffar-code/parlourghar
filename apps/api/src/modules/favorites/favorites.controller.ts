import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { FavoritesService } from "./favorites.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";

@ApiTags("favorites")
@Controller("favorites")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FavoritesController {
  constructor(private favoritesService: FavoritesService) {}

  @Get()
  list(@Request() req: { user: { sub: string } }) {
    return this.favoritesService.list(req.user.sub);
  }

  @Post()
  add(
    @Body() dto: { salonId?: string; stylistId?: string },
    @Request() req: { user: { sub: string } }
  ) {
    return this.favoritesService.add(req.user.sub, dto);
  }

  @Delete(":id")
  remove(
    @Param("id") id: string,
    @Request() req: { user: { sub: string } }
  ) {
    return this.favoritesService.remove(id, req.user.sub);
  }
}
