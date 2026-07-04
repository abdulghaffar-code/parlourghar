import { Module } from "@nestjs/common";
import { AdminSalonsController } from "./admin-salons.controller";
import { AdminSalonsService } from "./admin-salons.service";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Module({
  controllers: [AdminSalonsController],
  providers: [AdminSalonsService, PrismaService, AuditLogService],
})
export class AdminSalonsModule {}
