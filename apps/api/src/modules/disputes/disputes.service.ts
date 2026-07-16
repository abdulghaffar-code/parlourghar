import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Injectable()
export class DisputesService {
  constructor(private prisma: PrismaService, private auditLog: AuditLogService) {}

  list() {
    return this.prisma.dispute.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        salon: { select: { name: true } },
        client: { select: { name: true } },
        booking: { select: { bookingRef: true, total: true, status: true, slotTime: true } },
      },
    });
  }

  async getOne(id: string) {
    const dispute = await this.prisma.dispute.findUnique({
      where: { id },
      include: {
        salon: { select: { name: true, id: true } },
        client: { select: { name: true } },
        booking: { select: { bookingRef: true, total: true, serviceFee: true, status: true, slotTime: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!dispute) throw new NotFoundException("Dispute not found");
    return dispute;
  }

  async create(data: any) {
    const dispute = await this.prisma.dispute.create({
      data: {
        bookingId: data.bookingId,
        salonId: data.salonId,
        clientId: data.clientId,
        reasonTag: data.reasonTag,
        systemDiagnosisNote: data.systemDiagnosisNote,
      },
    });
    await this.auditLog.log({
      actionCategory: "DISPUTE",
      description: `New dispute created: ${data.reasonTag}`,
    });
    return dispute;
  }

  addMessage(disputeId: string, message: string, senderType: string) {
    return this.prisma.disputeMessage.create({
      data: { disputeId, message, senderType: senderType as any },
    });
  }

  async resolve(id: string, action: "RESOLVED_PAID" | "RESOLVED_REFUNDED", adminId: string) {
    const dispute = await this.prisma.dispute.update({
      where: { id },
      data: { status: action, resolvedByAdminId: adminId, resolvedAt: new Date() },
    });
    await this.auditLog.log({
      actorId: adminId,
      actorRole: "ADMIN",
      actionCategory: "DISPUTE",
      description: `Dispute ${id} resolved as ${action}`,
    });
    return dispute;
  }
}
