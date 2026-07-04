import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import type { CreateBookingDto } from "./dto/create-booking.dto";

const SERVICE_FEE = 150;

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async create(clientId: string, dto: CreateBookingDto) {
    const services = await this.prisma.service.findMany({
      where: { id: { in: dto.serviceIds } },
    });
    const subtotal = services.reduce((acc, s) => acc + s.price, 0);
    const total = subtotal + SERVICE_FEE;

    const booking = await this.prisma.booking.create({
      data: {
        clientId,
        salonId: dto.salonId,
        stylistId: dto.stylistId,
        slotTime: new Date(dto.slotTime),
        notes: dto.notes,
        subtotal,
        serviceFee: SERVICE_FEE,
        total,
        services: {
          create: dto.serviceIds.map((id) => ({ serviceId: id })),
        },
        bookingRef: `PG-${Date.now().toString(36).toUpperCase()}`,
      },
      include: {
        salon: true,
        services: { include: { service: true } },
        stylist: true,
      },
    });

    return booking;
  }

  async findMyBookings(clientId: string) {
    return this.prisma.booking.findMany({
      where: { clientId },
      include: {
        salon: true,
        services: { include: { service: true } },
        stylist: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async cancel(id: string, clientId: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException("Booking not found");
    if (booking.clientId !== clientId)
      throw new ForbiddenException("Cannot cancel another client's booking");

    return this.prisma.booking.update({
      where: { id },
      data: { status: "CANCELLED" },
    });
  }
}
