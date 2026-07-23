import { prisma } from "../../lib/prisma";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../common/app-error";
import { emitBookingNew, emitBookingCancelled, emitBookingStatus } from "../../realtime/io";
import type { BookingStatus } from "@prisma/client";
import type { CreateBookingInput } from "./bookings.schemas";

const SERVICE_FEE = 150;

export async function create(clientId: string, dto: CreateBookingInput) {
  const salon = await prisma.salon.findUnique({
    where: { id: dto.salonId },
    select: { status: true, isAcceptingBookings: true, isEmergencyShutdown: true },
  });
  if (!salon) throw new NotFoundError("Salon not found");
  if (salon.status !== "ACTIVE") {
    throw new BadRequestError("This salon isn't currently accepting bookings.");
  }
  if (!salon.isAcceptingBookings || salon.isEmergencyShutdown) {
    throw new BadRequestError("This salon isn't accepting new bookings right now.");
  }

  const services = await prisma.service.findMany({ where: { id: { in: dto.serviceIds } } });
  const subtotal = services.reduce((acc, s) => acc + s.price, 0);
  const total = subtotal + SERVICE_FEE;

  const booking = await prisma.booking.create({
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
    include: {
      salon: true,
      services: { include: { service: true } },
      stylist: true,
      client: { select: { id: true, name: true, phone: true } },
    },
  });

  // Notify the salon's dashboard in real time
  emitBookingNew(booking.salonId, booking);

  return booking;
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

  const updated = await prisma.booking.update({
    where: { id },
    data: { status: "CANCELLED" },
    include: { services: { include: { service: true } }, stylist: true },
  });

  // Notify the salon that a booking was cancelled
  emitBookingCancelled(updated.salonId, updated);

  return updated;
}

/**
 * Salon owner confirms / completes / updates a booking's status.
 * Verifies the booking belongs to the owner's salon, then notifies the client.
 */
export async function updateStatus(bookingId: string, ownerId: string, status: BookingStatus) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { salon: { select: { ownerId: true } } },
  });
  if (!booking) throw new NotFoundError("Booking not found");
  if (booking.salon.ownerId !== ownerId) {
    throw new ForbiddenError("Cannot update a booking for another owner's salon");
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { status },
    include: { salon: true, services: { include: { service: true } }, stylist: true },
  });

  // Notify the client whose booking changed
  emitBookingStatus(updated.clientId, updated);

  return updated;
}
