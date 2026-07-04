import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AdminFinancialsService {
  constructor(private prisma: PrismaService) {}

  async getSummary() {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [total, monthRev, salons] = await Promise.all([
      this.prisma.booking.aggregate({ _sum: { total: true }, where: { status: "COMPLETED" } }),
      this.prisma.booking.aggregate({ _sum: { total: true }, where: { status: "COMPLETED", createdAt: { gte: monthStart } } }),
      this.prisma.salon.findMany({ where: { onboardingStatus: "APPROVED" }, select: { commissionRate: true } }),
    ]);

    const totalRevenue = total._sum.total ?? 0;
    const monthRevenue = monthRev._sum.total ?? 0;
    const avgCommission = salons.length ? salons.reduce((a, s) => a + s.commissionRate, 0) / salons.length : 0;
    const commissionEarned = totalRevenue * (avgCommission / 100);

    return { totalRevenue, monthRevenue, avgCommission, commissionEarned };
  }

  async getCommissions() {
    const salons = await this.prisma.salon.findMany({
      where: { onboardingStatus: "APPROVED" },
      select: {
        id: true, name: true, area: true, commissionRate: true,
        _count: { select: { bookings: { where: { status: "COMPLETED" } } } },
        bookings: { where: { status: "COMPLETED" }, select: { total: true } },
      },
    });

    return salons.map((s) => {
      const totalRevenue = s.bookings.reduce((a, b) => a + b.total, 0);
      return {
        salonId: s.id,
        salonName: s.name,
        area: s.area,
        commissionRate: s.commissionRate,
        bookingCount: s._count.bookings,
        totalRevenue,
        commissionEarned: totalRevenue * (s.commissionRate / 100),
      };
    }).sort((a, b) => b.commissionEarned - a.commissionEarned);
  }
}
