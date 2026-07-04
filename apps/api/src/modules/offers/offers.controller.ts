import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { OffersService } from "./offers.service";

@ApiTags("offers")
@Controller("offers")
export class OffersController {
  constructor(private offersService: OffersService) {}

  @Get()
  findAll() {
    return this.offersService.findAll();
  }
}
