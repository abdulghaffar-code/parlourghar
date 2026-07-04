import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Injectable()
export class AdminSalonsService {
  constructor(private prisma: PrismaService, private auditLog: AuditLogService) {}

  async list(params: { search?: string; status?: string }) {
    const where: any = { onboardingStatus: "APPROVED" };
    if (params.status) where.status = params.status;
    if (params.search) where.name = { contains: params.search, mode: "insensitive" };

    const salons = await this.prisma.salon.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { stylists: { select: { id: true } }, _count: { select: { bookings: true } } },
    });

    const [totalRevAgg] = await Promise.all([
      this.prisma.booking.aggregate({ _sum: { total: true }, where: { status: "COMPLETED" } }),
    ]);

    const stats = {
      active: await this.prisma.salon.count({ where: { onboardingStatus: "APPROVED", status: "ACTIVE" } }),
      suspendedFlagged: await this.prisma.salon.count({
        where: { onboardingStatus: "APPROVED", status: { in: ["SUSPENDED", "FLAGGED"] } },
      }),
      monthlyVolume: await this.prisma.booking.aggregate({
        _sum: { total: true },
        where: {
          status: "COMPLETED",
          createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
        },
      }).then((r) => r._sum.total ?? 0),
    };

    return {
      salons: salons.map((s) => ({
        ...s,
        staffCount: s.stylists.length,
        bookingCount: s._count.bookings,
        stylists: undefined,
        _count: undefined,
      })),
      stats,
    };
  }

  async suspend(id: string, adminId: string) {
    const salon = await this.prisma.salon.update({ where: { id }, data: { status: "SUSPENDED" } });
    await this.auditLog.log({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Salon "${salon.name}" suspended` });
    return salon;
  }

  async flag(id: string, adminId: string, reason: string) {
    const salon = await this.prisma.salon.update({ where: { id }, data: { status: "FLAGGED", flagReason: reason } });
    await this.auditLog.log({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Salon "${salon.name}" flagged — ${reason}` });
    return salon;
  }

  async releaseFlag(id: string, adminId: string) {
    const salon = await this.prisma.salon.update({ where: { id }, data: { status: "ACTIVE", flagReason: null } });
    await this.auditLog.log({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Salon "${salon.name}" flag released` });
    return salon;
  }

  async updateCommission(id: string, adminId: string, rate: number) {
    const salon = await this.prisma.salon.update({ where: { id }, data: { commissionRate: rate } });
    await this.auditLog.log({ actorId: adminId, actorRole: "ADMIN", actionCategory: "COMMISSION", description: `Salon "${salon.name}" commission updated to ${rate}%` });
    return salon;
  }
}
