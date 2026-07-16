import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditLogService } from "../../common/services/audit-log.service";

@Injectable()
export class AdminSalonsService {
  constructor(private prisma: PrismaService, private auditLog: AuditLogService) {}

  async list(params: { search?: string; status?: string; page?: number; limit?: number }) {
    const page = params.page ?? 1;
    const limit = params.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: any = { onboardingStatus: "APPROVED" };
    if (params.status) where.status = params.status;
    if (params.search) where.name = { contains: params.search, mode: "insensitive" };

    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const [salons, total, active, suspendedFlagged, monthlyVolumeAgg] = await Promise.all([
      this.prisma.salon.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: { stylists: { select: { id: true } }, _count: { select: { bookings: true } } },
      }),
      this.prisma.salon.count({ where }),
      this.prisma.salon.count({ where: { onboardingStatus: "APPROVED", status: "ACTIVE" } }),
      this.prisma.salon.count({
        where: { onboardingStatus: "APPROVED", status: { in: ["SUSPENDED", "FLAGGED"] } },
      }),
      this.prisma.booking.aggregate({
        _sum: { total: true },
        where: { status: "COMPLETED", createdAt: { gte: monthStart } },
      }),
    ]);

    return {
      salons: salons.map((s) => ({
        ...s,
        staffCount: s.stylists.length,
        bookingCount: s._count.bookings,
        stylists: undefined,
        _count: undefined,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      stats: {
        active,
        suspendedFlagged,
        monthlyVolume: monthlyVolumeAgg._sum.total ?? 0,
      },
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
