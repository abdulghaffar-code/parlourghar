import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";

export async function list(params: { search?: string; status?: string; page?: number; limit?: number }) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 50;
  const skip = (page - 1) * limit;

  const where: any = { onboardingStatus: "APPROVED" };
  if (params.status) where.status = params.status;
  if (params.search) where.name = { contains: params.search, mode: "insensitive" };

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const [salons, total, active, suspendedFlagged, monthlyVolumeAgg] = await Promise.all([
    prisma.salon.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: { stylists: { select: { id: true } }, _count: { select: { bookings: true } } },
    }),
    prisma.salon.count({ where }),
    prisma.salon.count({ where: { onboardingStatus: "APPROVED", status: "ACTIVE" } }),
    prisma.salon.count({ where: { onboardingStatus: "APPROVED", status: { in: ["SUSPENDED", "FLAGGED"] } } }),
    prisma.booking.aggregate({ _sum: { total: true }, where: { status: "COMPLETED", createdAt: { gte: monthStart } } }),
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
    stats: { active, suspendedFlagged, monthlyVolume: monthlyVolumeAgg._sum.total ?? 0 },
  };
}

export async function suspend(id: string, adminId: string) {
  const salon = await prisma.salon.update({ where: { id }, data: { status: "SUSPENDED" } });
  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Salon "${salon.name}" suspended` });
  return salon;
}

export async function flag(id: string, adminId: string, reason: string) {
  const salon = await prisma.salon.update({ where: { id }, data: { status: "FLAGGED", flagReason: reason } });
  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Salon "${salon.name}" flagged — ${reason}` });
  return salon;
}

export async function releaseFlag(id: string, adminId: string) {
  const salon = await prisma.salon.update({ where: { id }, data: { status: "ACTIVE", flagReason: null } });
  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "SUSPENSION", description: `Salon "${salon.name}" flag released` });
  return salon;
}

export async function updateCommission(id: string, adminId: string, rate: number) {
  const salon = await prisma.salon.update({ where: { id }, data: { commissionRate: rate } });
  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "COMMISSION", description: `Salon "${salon.name}" commission updated to ${rate}%` });
  return salon;
}
