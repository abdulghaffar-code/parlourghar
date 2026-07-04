import { Module } from "@nestjs/common";
import { AdminClientsController } from "./admin-clients.controller";
import { AdminClientsService } from "./admin-clients.service";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Module({
  controllers: [AdminClientsController],
  providers: [AdminClientsService, PrismaService, AuditLogService],
})
export class AdminClientsModule {}
