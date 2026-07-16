import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AdminDashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats() {
    const [activeParlours, onboardingQueue, activeUsers, revenueAgg] = await Promise.all([
      this.prisma.salon.count({ where: { onboardingStatus: "APPROVED", status: "ACTIVE" } }),
      this.prisma.salon.count({ where: { onboardingStatus: "PENDING_REVIEW" } }),
      this.prisma.user.count({ where: { role: "CLIENT", isSuspended: false } }),
      this.prisma.booking.aggregate({ _sum: { total: true }, where: { status: "COMPLETED" } }),
    ]);
    return {
      activeParlours,
      onboardingQueue,
      activeUsers,
      grossVolume: revenueAgg._sum.total ?? 0,
    };
  }

  async getWeeklyVelocity() {
    const ranges = Array.from({ length: 7 }, (_, idx) => {
      const i = 6 - idx;
      const date = new Date();
      date.setDate(date.getDate() - i);
      const start = new Date(date.setHours(0, 0, 0, 0));
      const end = new Date(new Date(start).setHours(23, 59, 59, 999));
      return { day: start.toLocaleDateString("en-US", { weekday: "short" }), start, end };
    });

    const counts = await Promise.all(
      ranges.map(({ start, end }) =>
        this.prisma.booking.count({ where: { createdAt: { gte: start, lte: end } } })
      )
    );

    return ranges.map(({ day }, idx) => ({ day, bookings: counts[idx] }));
  }

  async getTopLocations() {
    const salons = await this.prisma.salon.groupBy({
      by: ["area"],
      _count: { id: true },
      where: { onboardingStatus: "APPROVED" },
      orderBy: { _count: { id: "desc" } },
      take: 6,
    });
    const maxCount = salons[0]?._count.id ?? 1;
    return salons.map((s) => ({
      area: s.area || "Uncategorized",
      count: s._count.id,
      maxCount,
    }));
  }

  async getRecentEvents() {
    return this.prisma.auditLogEntry.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    });
  }
}
