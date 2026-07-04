import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Injectable()
export class ApprovalsService {
  constructor(private prisma: PrismaService, private auditLog: AuditLogService) {}

  listPending() {
    return this.prisma.salon.findMany({
      where: { onboardingStatus: "PENDING_REVIEW" },
      orderBy: { updatedAt: "asc" },
      select: {
        id: true, name: true, area: true, onboardingStatus: true,
        onboardingStep: true, createdAt: true,
      },
    });
  }

  async getOne(id: string) {
    const salon = await this.prisma.salon.findUnique({
      where: { id },
      include: {
        services: { select: { name: true, price: true, category: true }, take: 10 },
        portfolioImages: { select: { imageUrl: true, category: true }, orderBy: { order: "asc" } },
      },
    });
    if (!salon) throw new NotFoundException("Salon not found");
    return salon;
  }

  async approve(id: string, adminId: string) {
    const salon = await this.prisma.salon.update({
      where: { id },
      data: { onboardingStatus: "APPROVED", isVerified: true, status: "ACTIVE" },
    });
    await this.auditLog.log({
      actorId: adminId,
      actorRole: "ADMIN",
      actionCategory: "APPROVAL",
      description: `Salon "${salon.name}" approved and whitelisted`,
    });
    return salon;
  }

  async reject(id: string, adminId: string, note: string) {
    const salon = await this.prisma.salon.update({
      where: { id },
      data: { onboardingStatus: "REJECTED", flagReason: note },
    });
    await this.auditLog.log({
      actorId: adminId,
      actorRole: "ADMIN",
      actionCategory: "APPROVAL",
      description: `Salon "${salon.name}" rejected — ${note}`,
    });
    return salon;
  }
}
