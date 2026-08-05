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
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 6);
  startDate.setHours(0, 0, 0, 0);

  const rawCounts = await prisma.$queryRaw<{ date: string; count: number }[]>`
    SELECT DATE("createdAt")::text AS date, CAST(COUNT(*) AS INTEGER) as count
    FROM "bookings"
    WHERE "createdAt" >= ${startDate}
    GROUP BY DATE("createdAt")
  `;

  const countsMap = new Map<string, number>();
  rawCounts.forEach(r => countsMap.set(r.date, r.count));

  return Array.from({ length: 7 }, (_, idx) => {
    const i = 6 - idx;
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    return {
      day: date.toLocaleDateString("en-US", { weekday: "short" }),
      bookings: countsMap.get(dateStr) || 0,
    };
  });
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
