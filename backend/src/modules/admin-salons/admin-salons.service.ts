import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";
import { NotFoundError } from "../../common/app-error";

export async function list(params: { search?: string; status?: string; page?: number; limit?: number }) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 50;
  const skip = (page - 1) * limit;

  const where: any = { onboardingStatus: "APPROVED" };
  if (params.status) where.status = params.status;
  if (params.search) where.name = { contains: params.search, mode: "insensitive" };

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const [salons, total, active, suspendedFlagged, monthBookingsAgg] = await Promise.all([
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
    prisma.booking.count({ where: { status: "COMPLETED", createdAt: { gte: monthStart } } }),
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
    stats: { active, suspendedFlagged, monthBookings: monthBookingsAgg },
  };
}

/**
 * Detailed parlour view: today's orders, the clients who placed them, and the
 * specific services booked today (used by the Parlour Registry detail drawer).
 */
export async function getDetail(id: string) {
  const salon = await prisma.salon.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true, phone: true, area: true, isSuspended: true } },
      stylists: { select: { id: true, name: true, title: true, status: true } },
      _count: { select: { bookings: true, reviews: true } },
    },
  });
  if (!salon) throw new NotFoundError("Salon not found");

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000 - 1);

  const todayBookings = await prisma.booking.findMany({
    where: { salonId: id, createdAt: { gte: dayStart, lte: dayEnd } },
    orderBy: { createdAt: "desc" },
    include: {
      client: { select: { id: true, name: true, email: true, phone: true, area: true } },
      services: { include: { service: { select: { id: true, name: true, category: true, price: true } } } },
    },
  });

  // Distinct clients who placed orders today.
  const clientMap = new Map<string, any>();
  todayBookings.forEach((b) => {
    if (!clientMap.has(b.client.id)) clientMap.set(b.client.id, b.client);
  });

  // Service breakdown: aggregate services booked today.
  const serviceCounts = new Map<string, { name: string; category: string; price: number; count: number }>();
  todayBookings.forEach((b) =>
    b.services.forEach((bs) => {
      const key = bs.service.id;
      const cur = serviceCounts.get(key) ?? {
        name: bs.service.name,
        category: bs.service.category,
        price: bs.service.price,
        count: 0,
      };
      cur.count += 1;
      serviceCounts.set(key, cur);
    })
  );

  return {
    salon: {
      id: salon.id,
      name: salon.name,
      slug: salon.slug,
      area: salon.area,
      address: salon.address,
      status: salon.status,
      onboardingStatus: salon.onboardingStatus,
      rating: salon.rating,
      totalReviews: salon.totalReviews,
      isVerified: salon.isVerified,
      isAcceptingBookings: salon.isAcceptingBookings,
      createdAt: salon.createdAt,
      owner: salon.owner,
      staffCount: salon.stylists.length,
      totalBookings: salon._count.bookings,
      totalReviewsCount: salon._count.reviews,
    },
    today: {
      orderCount: todayBookings.length,
      clients: Array.from(clientMap.values()),
      bookings: todayBookings.map((b) => ({
        id: b.id,
        bookingRef: b.bookingRef,
        client: { id: b.client.id, name: b.client.name, phone: b.client.phone },
        slotTime: b.slotTime,
        status: b.status,
        services: b.services.map((bs) => ({
          id: bs.service.id,
          name: bs.service.name,
          category: bs.service.category,
          price: bs.service.price,
        })),
      })),
      serviceBreakdown: Array.from(serviceCounts.values()),
    },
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
