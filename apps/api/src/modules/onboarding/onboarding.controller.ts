import { Controller, Get, Post, Body, UseGuards, Request } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { OnboardingService } from "./onboarding.service";
import { JwtAuthGuard } from "../../common/guards/jwt.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Onboarding")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("SALON_OWNER")
@Controller("onboarding")
export class OnboardingController {
  constructor(private readonly service: OnboardingService) {}

  @Get("progress")
  getProgress(@Request() req: any) {
    return this.service.getProgress(req.user.id);
  }

  @Post("step/1")
  saveStep1(@Request() req: any, @Body() body: any) {
    return this.service.saveStep1(req.user.id, body);
  }

  @Post("step/2")
  saveStep2(@Request() req: any, @Body() body: any) {
    return this.service.saveStep2(req.user.id, body);
  }

  @Post("step/3")
  saveStep3(@Request() req: any, @Body() body: any) {
    return this.service.saveStep3(req.user.id, body);
  }

  @Post("step/4")
  saveStep4(@Request() req: any, @Body() body: any) {
    return this.service.saveStep4(req.user.id, body);
  }
}
