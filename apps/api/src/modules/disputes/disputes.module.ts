import { Module } from "@nestjs/common";
import { DisputesController } from "./disputes.controller";
import { DisputesService } from "./disputes.service";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Module({
  controllers: [DisputesController],
  providers: [DisputesService, PrismaService, AuditLogService],
})
export class DisputesModule {}
