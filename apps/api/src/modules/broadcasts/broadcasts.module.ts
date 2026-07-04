import { Module } from "@nestjs/common";
import { BroadcastsController } from "./broadcasts.controller";
import { BroadcastsService } from "./broadcasts.service";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Module({
  controllers: [BroadcastsController],
  providers: [BroadcastsService, PrismaService, AuditLogService],
})
export class BroadcastsModule {}
