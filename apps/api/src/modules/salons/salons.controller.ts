import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiTags, ApiQuery } from "@nestjs/swagger";
import { SalonsService } from "./salons.service";

@ApiTags("salons")
@Controller("salons")
export class SalonsController {
  constructor(private salonsService: SalonsService) {}

  @Get()
  @ApiQuery({ name: "area", required: false })
  @ApiQuery({ name: "service", required: false })
  @ApiQuery({ name: "openNow", required: false, type: Boolean })
  @ApiQuery({ name: "hasBackupGenerator", required: false, type: Boolean })
  @ApiQuery({ name: "femaleOnly", required: false, type: Boolean })
  @ApiQuery({ name: "hasParking", required: false, type: Boolean })
  @ApiQuery({ name: "minPrice", required: false, type: Number })
  @ApiQuery({ name: "maxPrice", required: false, type: Number })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  findAll(@Query() query: Record<string, string>) {
    return this.salonsService.findAll({
      area: query.area,
      service: query.service,
      openNow: query.openNow === "true",
      hasBackupGenerator: query.hasBackupGenerator === "true",
      femaleOnly: query.femaleOnly === "true",
      hasParking: query.hasParking === "true",
      minPrice: query.minPrice ? Number(query.minPrice) : undefined,
      maxPrice: query.maxPrice ? Number(query.maxPrice) : undefined,
      page: query.page ? Number(query.page) : 1,
      limit: query.limit ? Number(query.limit) : 10,
    });
  }

  @Get("featured")
  findFeatured() {
    return this.salonsService.findFeatured();
  }

  @Get(":slug")
  findOne(@Param("slug") slug: string) {
    return this.salonsService.findBySlug(slug);
  }

  @Get(":salonId/services")
  getServices(@Param("salonId") salonId: string) {
    return this.salonsService.getServices(salonId);
  }

  @Get(":salonId/reviews")
  getReviews(@Param("salonId") salonId: string) {
    return this.salonsService.getReviews(salonId);
  }
}
