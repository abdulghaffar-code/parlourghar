import { Module } from "@nestjs/common";
import { MerchantDashboardController } from "./merchant-dashboard.controller";
import { MerchantDashboardService } from "./merchant-dashboard.service";
import { PrismaService } from "../../prisma/prisma.service";

@Module({
  controllers: [MerchantDashboardController],
  providers: [MerchantDashboardService, PrismaService],
})
export class MerchantDashboardModule {}
