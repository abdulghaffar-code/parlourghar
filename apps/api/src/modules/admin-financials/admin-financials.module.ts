import { Module } from "@nestjs/common";
import { AdminFinancialsController } from "./admin-financials.controller";
import { AdminFinancialsService } from "./admin-financials.service";
import { PrismaService } from "../../prisma/prisma.service";

@Module({
  controllers: [AdminFinancialsController],
  providers: [AdminFinancialsService, PrismaService],
})
export class AdminFinancialsModule {}
