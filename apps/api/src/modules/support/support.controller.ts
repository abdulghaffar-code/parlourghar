import { Controller, Post, Body, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { SupportService } from "./support.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";

@ApiTags("support")
@Controller("support")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SupportController {
  constructor(private supportService: SupportService) {}

  @Post("feedback")
  submitFeedback(
    @Body() dto: { serviceId?: string; rating: number; comment: string },
    @Request() req: { user: { sub: string } }
  ) {
    return this.supportService.submitFeedback(req.user.sub, dto);
  }

  @Post("ticket")
  createTicket(
    @Body() dto: { subject: string; message: string },
    @Request() req: { user: { sub: string } }
  ) {
    return this.supportService.createTicket(req.user.sub, dto);
  }
}
