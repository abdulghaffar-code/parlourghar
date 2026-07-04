import { Module } from "@nestjs/common";
import { ApprovalsController } from "./approvals.controller";
import { ApprovalsService } from "./approvals.service";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Module({
  controllers: [ApprovalsController],
  providers: [ApprovalsService, PrismaService, AuditLogService],
})
export class ApprovalsModule {}
