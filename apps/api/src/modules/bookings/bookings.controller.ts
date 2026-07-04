import { Controller, Get, Post, Patch, Body, Param, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { BookingsService } from "./bookings.service";
import { CreateBookingDto } from "./dto/create-booking.dto";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";

@ApiTags("bookings")
@Controller("bookings")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post()
  create(
    @Body() dto: CreateBookingDto,
    @Request() req: { user: { sub: string } }
  ) {
    return this.bookingsService.create(req.user.sub, dto);
  }

  @Get("my")
  findMine(@Request() req: { user: { sub: string } }) {
    return this.bookingsService.findMyBookings(req.user.sub);
  }

  @Patch(":id/cancel")
  cancel(
    @Param("id") id: string,
    @Request() req: { user: { sub: string } }
  ) {
    return this.bookingsService.cancel(id, req.user.sub);
  }
}
