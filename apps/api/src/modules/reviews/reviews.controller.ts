import { Controller, Post, Body, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { ReviewsService } from "./reviews.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";

@ApiTags("reviews")
@Controller("reviews")
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Body() dto: { salonId: string; rating: number; comment: string },
    @Request() req: { user: { sub: string } }
  ) {
    return this.reviewsService.create(req.user.sub, dto);
  }
}
