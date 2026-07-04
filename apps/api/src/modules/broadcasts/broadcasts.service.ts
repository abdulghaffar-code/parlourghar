import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Injectable()
export class BroadcastsService {
  constructor(private prisma: PrismaService, private auditLog: AuditLogService) {}

  list() {
    return this.prisma.broadcastMessage.findMany({
      orderBy: { createdAt: "desc" },
      include: { sentByAdmin: { select: { name: true } } },
      take: 50,
    });
  }

  async create(data: any, adminId: string) {
    const broadcast = await this.prisma.broadcastMessage.create({
      data: {
        targetAudience: data.targetAudience,
        urgencyLevel: data.urgencyLevel,
        geoFocus: data.geoFocus || null,
        messageBody: data.messageBody,
        status: data.scheduledFor ? "SCHEDULED" : "SENT",
        scheduledFor: data.scheduledFor ? new Date(data.scheduledFor) : null,
        sentByAdminId: adminId,
      },
    });
    await this.auditLog.log({
      actorId: adminId,
      actorRole: "ADMIN",
      actionCategory: "BROADCAST",
      description: `Broadcast sent to ${data.targetAudience}: "${data.messageBody.slice(0, 40)}..."`,
    });
    return broadcast;
  }
}
