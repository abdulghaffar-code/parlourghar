import { prisma } from "../../lib/prisma";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../common/app-error";
import { emitBookingNew, emitBookingCancelled, emitBookingStatus } from "../../realtime/io";
import type { BookingStatus } from "../../generated/prisma/client";
import type { CreateBookingInput } from "./bookings.schemas";

const SERVICE_FEE = 150;

// ─── Client-facing serialization ─────────────────────────────────────────────
// The frontend `Booking` type declares a nested `priceBreakdown` object and a
// flat `services: Service[]` array, but Prisma stores flat scalar fields
// (subtotal/serviceFee/discount/total) and join rows (services: [{ service }]).
// This mapper bridges the two so client endpoints return the shape the UI
// expects (previously the appointments page crashed on `priceBreakdown.total`).
interface RawBookingService {
  service: {
    id: string;
    salonId: string;
    name: string;
    description: string;
    category: string;
    durationMins: number;
    price: number;
  };
}

interface RawBooking {
  id: string;
  bookingRef: string;
  clientId: string;
  slotTime: Date;
  status: BookingStatus;
  notes: string | null;
  subtotal: number;
  serviceFee: number;
  discount: number;
  total: number;
  createdAt: Date;
  salon?: { id: string; slug: string; name: string; area: string; address: string } | null;
  services?: RawBookingService[];
  stylist?: { id: string; salonId: string; name: string; title: string; avatarUrl: string | null } | null;
}

function toClientBooking(b: RawBooking) {
  return {
    id: b.id,
    bookingRef: b.bookingRef,
    clientId: b.clientId,
    salon: b.salon
      ? {
          id: b.salon.id,
          slug: b.salon.slug,
          name: b.salon.name,
          area: b.salon.area,
          address: b.salon.address,
        }
      : null,
    services: (b.services ?? []).map((s) => s.service),
    stylist: b.stylist
      ? {
          id: b.stylist.id,
          salonId: b.stylist.salonId,
          name: b.stylist.name,
          title: b.stylist.title,
          avatarUrl: b.stylist.avatarUrl ?? undefined,
        }
      : undefined,
    slotTime: b.slotTime.toISOString(),
    status: b.status,
    priceBreakdown: {
      subtotal: b.subtotal,
      serviceFee: b.serviceFee,
      discount: b.discount,
      total: b.total,
    },
    notes: b.notes ?? undefined,
    createdAt: b.createdAt.toISOString(),
  };
}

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

  if (dto.serviceIds.length === 0) {
    throw new BadRequestError("Select at least one service to book.");
  }

  // Dedupe — duplicate ids would otherwise trip the composite PK on the join
  // table (@@id([bookingId, serviceId])) and crash to an uncaught 500.
  const serviceIds = [...new Set(dto.serviceIds)];
  const services = await prisma.service.findMany({ where: { id: { in: serviceIds } } });

  // Defend against stale/foreign service IDs: creating the join rows with an
  // unknown serviceId would throw a raw FK constraint error (→ 500). Return a
  // clear 400 instead so the client can refresh its menu.
  const missing = serviceIds.filter((id) => !services.some((s) => s.id === id));
  if (missing.length > 0) {
    throw new BadRequestError(
      `Some services are no longer available (${missing.join(", ")}). Please refresh and try again.`
    );
  }
  const foreign = services.filter((s) => s.salonId !== dto.salonId);
  if (foreign.length > 0) {
    throw new BadRequestError("Selected services don't belong to this salon.");
  }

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
      services: { create: serviceIds.map((id) => ({ serviceId: id })) },
      bookingRef: `PG-${Date.now().toString(36).toUpperCase()}`,
    },
    include: {
      salon: true,
      services: { include: { service: true } },
      stylist: true,
      client: { select: { id: true, name: true, phone: true } },
    },
  });

  // Notify the salon's dashboard in real time (raw shape — the salon panel reads it)
  emitBookingNew(booking.salonId, booking);

  return toClientBooking(booking);
}

export async function findMyBookings(clientId: string) {
  const bookings = await prisma.booking.findMany({
    where: { clientId },
    include: { salon: true, services: { include: { service: true } }, stylist: true },
    orderBy: { createdAt: "desc" },
  });
  return bookings.map(toClientBooking);
}

export async function cancel(id: string, clientId: string) {
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new NotFoundError("Booking not found");
  if (booking.clientId !== clientId) throw new ForbiddenError("Cannot cancel another client's booking");

  const updated = await prisma.booking.update({
    where: { id },
    data: { status: "CANCELLED" },
    include: {
      salon: { select: { id: true, slug: true, name: true, area: true, address: true } },
      services: { include: { service: true } },
      stylist: true,
    },
  });

  // Notify the salon that a booking was cancelled
  emitBookingCancelled(updated.salonId, updated);

  return toClientBooking(updated);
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

  return toClientBooking(updated);
}
