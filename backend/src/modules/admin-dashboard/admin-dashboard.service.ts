import { prisma } from "../../lib/prisma";

export async function getStats() {
  const [activeParlours, onboardingQueue, activeUsers, totalBookings, monthBookings] = await Promise.all([
    prisma.salon.count({ where: { onboardingStatus: "APPROVED", status: "ACTIVE" } }),
    prisma.salon.count({ where: { onboardingStatus: "PENDING_REVIEW" } }),
    prisma.user.count({ where: { role: "CLIENT", isSuspended: false } }),
    prisma.booking.count(),
    prisma.booking.count({ where: { createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } } }),
  ]);
  return { activeParlours, onboardingQueue, activeUsers, totalBookings, monthBookings };
}

export async function getWeeklyVelocity() {
  const ranges = Array.from({ length: 7 }, (_, idx) => {
    const i = 6 - idx;
    const date = new Date();
    date.setDate(date.getDate() - i);
    const start = new Date(date.setHours(0, 0, 0, 0));
    const end = new Date(new Date(start).setHours(23, 59, 59, 999));
    return { day: start.toLocaleDateString("en-US", { weekday: "short" }), start, end };
  });

  const counts = await Promise.all(
    ranges.map(({ start, end }) => prisma.booking.count({ where: { createdAt: { gte: start, lte: end } } }))
  );

  return ranges.map(({ day }, idx) => ({ day, bookings: counts[idx] }));
}

export async function getTopLocations() {
  const salons = await prisma.salon.groupBy({
    by: ["area"],
    _count: { id: true },
    where: { onboardingStatus: "APPROVED" },
    orderBy: { _count: { id: "desc" } },
    take: 6,
  });
  const maxCount = salons[0]?._count.id ?? 1;
  return salons.map((s) => ({ area: s.area || "Uncategorized", count: s._count.id, maxCount }));
}

export async function getRecentEvents() {
  return prisma.auditLogEntry.findMany({ orderBy: { createdAt: "desc" }, take: 10 });
}
