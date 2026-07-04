import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class MerchantDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private async getSalon(ownerId: string) {
    return this.prisma.salon.findFirst({ where: { ownerId } });
  }

  async getStats(ownerId: string) {
    const salon = await this.getSalon(ownerId);
    if (!salon) return { monthlyEarnings: 0, sittingsCompleted: 0, upcomingToday: 0, rating: 0 };

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart.getTime() + 86400000);

    const [completed, upcomingToday, ratingAgg] = await Promise.all([
      this.prisma.booking.findMany({
        where: { salonId: salon.id, status: "COMPLETED", createdAt: { gte: monthStart } },
        select: { total: true },
      }),
      this.prisma.booking.count({
        where: {
          salonId: salon.id,
          status: { in: ["CONFIRMED", "PENDING"] },
          slotTime: { gte: todayStart, lt: todayEnd },
        },
      }),
      this.prisma.review.aggregate({
        where: { salonId: salon.id },
        _avg: { rating: true },
        _count: true,
      }),
    ]);

    return {
      monthlyEarnings: completed.reduce((sum, b) => sum + (b.total ?? 0), 0),
      sittingsCompleted: completed.length,
      upcomingToday,
      rating: ratingAgg._avg.rating ?? 0,
      reviewCount: ratingAgg._count,
    };
  }

  async getTodaySchedule(ownerId: string) {
    const salon = await this.getSalon(ownerId);
    if (!salon) return [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart.getTime() + 86400000);

    return this.prisma.booking.findMany({
      where: {
        salonId: salon.id,
        slotTime: { gte: todayStart, lt: todayEnd },
        status: { not: "CANCELLED" },
      },
      include: {
        client: { select: { name: true, phone: true } },
        stylist: { select: { name: true } },
        services: { include: { service: { select: { name: true, durationMins: true } } } },
      },
      orderBy: { slotTime: "asc" },
    });
  }

  async getClients(ownerId: string, search?: string) {
    const salon = await this.getSalon(ownerId);
    if (!salon) return [];

    const bookings = await this.prisma.booking.findMany({
      where: search
        ? { salonId: salon.id, client: { OR: [{ name: { contains: search } }, { phone: { contains: search } }] } }
        : { salonId: salon.id },
      include: { client: { select: { id: true, name: true, phone: true, area: true } } },
      orderBy: { createdAt: "desc" },
    });

    const clientMap = new Map<string, { id: string; name: string; phone: string | null; area: string | null; bookingCount: number }>();
    for (const b of bookings) {
      const c = b.client;
      if (!c) continue;
      if (!clientMap.has(c.id)) {
        clientMap.set(c.id, { ...c, bookingCount: 0 });
      }
      clientMap.get(c.id)!.bookingCount++;
    }

    return Array.from(clientMap.values());
  }

  async getBookings(ownerId: string, status?: string) {
    const salon = await this.getSalon(ownerId);
    if (!salon) return [];

    return this.prisma.booking.findMany({
      where: {
        salonId: salon.id,
        ...(status ? { status: status as any } : {}),
      },
      include: {
        client: { select: { name: true, phone: true } },
        stylist: { select: { name: true } },
        services: { include: { service: { select: { name: true, price: true, durationMins: true } } } },
      },
      orderBy: { slotTime: "desc" },
      take: 50,
    });
  }

  async getServices(ownerId: string) {
    const salon = await this.getSalon(ownerId);
    if (!salon) return [];
    return this.prisma.service.findMany({ where: { salonId: salon.id }, orderBy: { name: "asc" } });
  }

  async getReviews(ownerId: string) {
    const salon = await this.getSalon(ownerId);
    if (!salon) return [];

    return this.prisma.review.findMany({
      where: { salonId: salon.id },
      include: { client: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
  }

  async toggleAcceptingBookings(ownerId: string, value: boolean) {
    const salon = await this.getSalon(ownerId);
    if (!salon) return null;
    return this.prisma.salon.update({
      where: { id: salon.id },
      data: { isAcceptingBookings: value },
      select: { id: true, isAcceptingBookings: true },
    });
  }
}
