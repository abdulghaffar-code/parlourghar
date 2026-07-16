import { prisma } from "../../lib/prisma";
import { ForbiddenError, NotFoundError } from "../../common/app-error";
import type { CreateBookingInput } from "./bookings.schemas";

const SERVICE_FEE = 150;

export async function create(clientId: string, dto: CreateBookingInput) {
  const services = await prisma.service.findMany({ where: { id: { in: dto.serviceIds } } });
  const subtotal = services.reduce((acc, s) => acc + s.price, 0);
  const total = subtotal + SERVICE_FEE;

  return prisma.booking.create({
    data: {
      clientId,
      salonId: dto.salonId,
      stylistId: dto.stylistId,
      slotTime: new Date(dto.slotTime),
      notes: dto.notes,
      subtotal,
      serviceFee: SERVICE_FEE,
      total,
      services: { create: dto.serviceIds.map((id) => ({ serviceId: id })) },
      bookingRef: `PG-${Date.now().toString(36).toUpperCase()}`,
    },
    include: { salon: true, services: { include: { service: true } }, stylist: true },
  });
}

export async function findMyBookings(clientId: string) {
  return prisma.booking.findMany({
    where: { clientId },
    include: { salon: true, services: { include: { service: true } }, stylist: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function cancel(id: string, clientId: string) {
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new NotFoundError("Booking not found");
  if (booking.clientId !== clientId) throw new ForbiddenError("Cannot cancel another client's booking");

  return prisma.booking.update({ where: { id }, data: { status: "CANCELLED" } });
}
