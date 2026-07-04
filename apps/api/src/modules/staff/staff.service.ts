import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  private async getSalonId(ownerId: string): Promise<string> {
    const salon = await this.prisma.salon.findFirst({ where: { ownerId }, select: { id: true } });
    if (!salon) throw new NotFoundException("Salon not found");
    return salon.id;
  }

  async list(ownerId: string) {
    const salonId = await this.getSalonId(ownerId);
    return this.prisma.stylist.findMany({
      where: { salonId },
      orderBy: { name: "asc" },
    });
  }

  async create(ownerId: string, data: { name: string; title?: string; avatarUrl?: string }) {
    const salonId = await this.getSalonId(ownerId);
    return this.prisma.stylist.create({
      data: { salonId, name: data.name, title: data.title ?? "", avatarUrl: data.avatarUrl },
    });
  }

  async update(
    ownerId: string,
    stylistId: string,
    data: { name?: string; title?: string; avatarUrl?: string; status?: string },
  ) {
    const salonId = await this.getSalonId(ownerId);
    const stylist = await this.prisma.stylist.findFirst({ where: { id: stylistId, salonId } });
    if (!stylist) throw new NotFoundException("Stylist not found");
    return this.prisma.stylist.update({
      where: { id: stylistId },
      data: { ...(data as any) },
    });
  }

  async remove(ownerId: string, stylistId: string) {
    const salonId = await this.getSalonId(ownerId);
    const stylist = await this.prisma.stylist.findFirst({ where: { id: stylistId, salonId } });
    if (!stylist) throw new NotFoundException("Stylist not found");
    await this.prisma.stylist.delete({ where: { id: stylistId } });
    return { success: true };
  }

  async getSchedule(ownerId: string) {
    const salonId = await this.getSalonId(ownerId);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart.getTime() + 86400000);

    return this.prisma.staffSchedule.findMany({
      where: {
        staff: { salonId },
        date: { gte: todayStart, lt: todayEnd },
      },
      include: { staff: { select: { name: true, title: true, status: true } } },
      orderBy: { startTime: "asc" },
    });
  }
}
