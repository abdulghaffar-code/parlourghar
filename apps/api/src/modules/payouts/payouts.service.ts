import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class PayoutsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getSalon(ownerId: string) {
    const salon = await this.prisma.salon.findFirst({ where: { ownerId } });
    if (!salon) throw new NotFoundException("Salon not found");
    return salon;
  }

  async getSettings(ownerId: string) {
    const salon = await this.getSalon(ownerId);
    const settings = await this.prisma.payoutSettings.findUnique({ where: { salonId: salon.id } });
    return settings ?? { salonId: salon.id, codEnabled: true, bankName: null, accountNumber: null };
  }

  async updateSettings(ownerId: string, data: { codEnabled?: boolean; bankName?: string; accountNumber?: string }) {
    const salon = await this.getSalon(ownerId);
    return this.prisma.payoutSettings.upsert({
      where: { salonId: salon.id },
      create: { salonId: salon.id, ...data },
      update: { ...data },
    });
  }

  async getAlerts(ownerId: string) {
    const salon = await this.getSalon(ownerId);
    return this.prisma.platformAlert.findMany({
      where: { salonId: salon.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  }

  async markAlertsRead(ownerId: string) {
    const salon = await this.getSalon(ownerId);
    await this.prisma.platformAlert.updateMany({
      where: { salonId: salon.id, isRead: false },
      data: { isRead: true },
    });
    return { success: true };
  }

  async toggleEmergencyShutdown(ownerId: string, value: boolean) {
    const salon = await this.getSalon(ownerId);
    return this.prisma.salon.update({
      where: { id: salon.id },
      data: { isEmergencyShutdown: value, isAcceptingBookings: value ? false : undefined },
      select: { id: true, isEmergencyShutdown: true, isAcceptingBookings: true },
    });
  }
}
