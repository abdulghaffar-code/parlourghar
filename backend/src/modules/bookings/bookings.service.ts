import { prisma } from "../../lib/prisma";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../common/app-error";
import { emitBookingNew, emitBookingCancelled, emitBookingStatus } from "../../realtime/io";
import { sendWhatsAppMessage, formatKarachiDateTime, FRONTEND_URL } from "../../lib/whatsapp";
import type { BookingStatus } from "../../generated/prisma/client";
import type { CreateBookingInput } from "./bookings.schemas";

/** Comma-joined service names (catalog + any custom one), for WhatsApp message bodies. */
function serviceNamesList(b: { services?: RawBookingService[]; customServiceName?: string | null }): string {
  const names = (b.services ?? []).map((s) => s.service.name);
  if (b.customServiceName) names.push(b.customServiceName);
  return names.length ? names.join(", ") : "—";
}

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
  // Set only when the client added a one-off service the salon's menu
  // didn't list — see the "custom service" step in the booking wizard.
  customServiceName?: string | null;
  customServicePrice?: number | null;
  groupId?: string | null;
  salon?: {
    id: string;
    slug: string;
    name: string;
    area: string;
    address: string;
    lat: number;
    lng: number;
    whatsapp: string | null;
    phone: string | null;
    contactEmail: string | null;
    logoUrl: string | null;
  } | null;
  services?: RawBookingService[];
  stylist?: { id: string; salonId: string; name: string; title: string; avatarUrl: string | null } | null;
}

function toClientBooking(b: RawBooking) {
  const services = (b.services ?? []).map((s) => s.service);
  if (b.customServiceName) {
    services.push({
      id: `custom-${b.id}`,
      salonId: b.salon?.id ?? "",
      name: b.customServiceName,
      description: "",
      category: "Custom",
      durationMins: 0,
      price: b.customServicePrice ?? 0,
    });
  }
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
          lat: b.salon.lat,
          lng: b.salon.lng,
          whatsapp: b.salon.whatsapp ?? undefined,
          phone: b.salon.phone ?? undefined,
          contactEmail: b.salon.contactEmail ?? undefined,
          logoUrl: b.salon.logoUrl ?? undefined,
        }
      : null,
    services,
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
    groupId: b.groupId ?? undefined,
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

  const hasCustomService = Boolean(dto.customServiceName?.trim());
  if (dto.serviceIds.length === 0 && !hasCustomService) {
    throw new BadRequestError("Select at least one service to book.");
  }

  // Dedupe — duplicate ids would otherwise trip the composite PK on the join
  // table (@@id([bookingId, serviceId])) and crash to an uncaught 500.
  const serviceIds = [...new Set(dto.serviceIds)];
  const services = serviceIds.length
    ? await prisma.service.findMany({ where: { id: { in: serviceIds } } })
    : [];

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

  const customPrice = hasCustomService ? Math.max(0, dto.customServicePrice ?? 0) : 0;
  const subtotal = services.reduce((acc, s) => acc + s.price, 0) + customPrice;
  // No platform/service fee — the total charged must match exactly what
  // the client saw in the booking wizard before confirming, or it reads as
  // the price silently jumping afterward.
  const total = subtotal;

  // Re-check the slot server-side — the wizard's Step 2 already greys out
  // taken slots (via GET /salons/:id/booked-slots), but that's just a
  // display hint from a moment ago; two clients racing for the same slot
  // could both see it open and both submit. This is the actual guard.
  // Bookings sharing this same groupId are excluded — a multi-person "party
  // of N" submission legitimately books several people into the identical
  // slot on purpose (separate chairs/stylists at once), one create() call
  // per person, so the first person's just-created row must not block the
  // second's.
  const slotTime = new Date(dto.slotTime);
  const slotTaken = await prisma.booking.findFirst({
    where: {
      salonId: dto.salonId,
      slotTime,
      status: { not: "CANCELLED" },
      ...(dto.groupId ? { groupId: { not: dto.groupId } } : {}),
    },
    select: { id: true },
  });
  if (slotTaken) {
    throw new BadRequestError("This time slot was just booked by someone else. Please pick another time.");
  }

  const booking = await prisma.booking.create({
    data: {
      clientId,
      salonId: dto.salonId,
      stylistId: dto.stylistId,
      slotTime: new Date(dto.slotTime),
      notes: dto.notes,
      subtotal,
      serviceFee: 0,
      total,
      customServiceName: hasCustomService ? dto.customServiceName!.trim() : undefined,
      customServicePrice: hasCustomService ? customPrice : undefined,
      groupId: dto.groupId,
      services: serviceIds.length ? { create: serviceIds.map((id) => ({ serviceId: id })) } : undefined,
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

  // Fire-and-forget WhatsApp to both sides — never let a notification hiccup
  // fail the booking itself. The salon gets the actionable "someone wants to
  // book" ping; the client gets a lightweight receipt confirming their
  // request actually went through (the real "it's happening" news comes
  // later, over the CONFIRMED/CANCELLED messages below in updateStatus()).
  sendWhatsAppMessage(
    booking.salon?.whatsapp ?? null,
    `📅 *New Booking Received!*\n\n*${booking.client.name}* just booked at *${booking.salon?.name}*.\n\n🧾 Service(s): ${serviceNamesList(booking)}\n🗓️ Date & Time: ${formatKarachiDateTime(booking.slotTime)}\n💰 Total: Rs. ${booking.total}\n\nView & manage: ${FRONTEND_URL}/parlour/bookings`,
    "BOOKING_NEW"
  ).catch((err) => console.error(`[BOOKING] Failed to send new-booking WhatsApp for ${booking.id}:`, err));

  sendWhatsAppMessage(
    booking.client.phone,
    `📨 *Booking Request Sent!*\n\nYour request has been sent to *${booking.salon?.name}*.\n\n🧾 Service(s): ${serviceNamesList(booking)}\n🗓️ Date & Time: ${formatKarachiDateTime(booking.slotTime)}\n\nWe'll notify you the moment they respond. Track it here: ${FRONTEND_URL}/appointments`,
    "BOOKING_REQUEST_SENT"
  ).catch((err) => console.error(`[BOOKING] Failed to send request-sent WhatsApp for ${booking.id}:`, err));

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
  if (booking.status !== "PENDING" && booking.status !== "AWAITING_SLOT") {
    throw new BadRequestError("This booking can no longer be cancelled from here — it's already been accepted, completed, or cancelled.");
  }

  const updated = await prisma.booking.update({
    where: { id },
    data: { status: "CANCELLED" },
    include: {
      salon: {
        select: {
          id: true, slug: true, name: true, area: true, address: true, lat: true, lng: true,
          whatsapp: true, phone: true, contactEmail: true, logoUrl: true,
        },
      },
      services: { include: { service: true } },
      stylist: true,
      client: { select: { name: true } },
    },
  });

  // Notify the salon that a booking was cancelled
  emitBookingCancelled(updated.salonId, updated);

  sendWhatsAppMessage(
    updated.salon?.whatsapp ?? null,
    `🚫 *Booking Cancelled*\n\n*${updated.client.name}* has cancelled their booking with *${updated.salon?.name}*.\n\n🧾 Service(s): ${serviceNamesList(updated)}\n🗓️ Was scheduled for: ${formatKarachiDateTime(updated.slotTime)}\n\nView your bookings: ${FRONTEND_URL}/parlour/bookings`,
    "BOOKING_CANCELLED_BY_CLIENT"
  ).catch((err) => console.error(`[BOOKING] Failed to send cancellation WhatsApp for ${updated.id}:`, err));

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

  // Guard against acting on a booking that's moved on from the state this
  // action assumes — most importantly, the client cancelling it out from
  // under a still-pending request the salon hasn't responded to yet within
  // the window (or hasn't refreshed to see). Without this, "Accept" on a
  // stale card could silently revive a booking the client already walked
  // away from and rebooked elsewhere.
  const wasPending = booking.status === "PENDING" || booking.status === "AWAITING_SLOT";
  if ((status === "CONFIRMED" || status === "CANCELLED") && !wasPending) {
    throw new BadRequestError(
      booking.status === "CANCELLED"
        ? "This booking was already cancelled by the client."
        : `This booking is already ${booking.status.toLowerCase()} and can no longer be accepted or rejected.`
    );
  }
  if (status === "COMPLETED" && booking.status !== "CONFIRMED") {
    throw new BadRequestError("Only an accepted booking can be marked as arrived.");
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { status },
    include: {
      salon: true,
      services: { include: { service: true } },
      stylist: true,
      client: { select: { name: true, phone: true } },
    },
  });

  // Notify the client whose booking changed
  emitBookingStatus(updated.clientId, updated);

  // Every one of these is fire-and-forget — a WhatsApp hiccup here must
  // never fail the status update itself.
  if (status === "CONFIRMED") {
    sendWhatsAppMessage(
      updated.client.phone,
      `✅ *Booking Confirmed!*\n\nGood news! *${updated.salon.name}* has accepted your booking.\n\n🧾 Service(s): ${serviceNamesList(updated)}\n🗓️ Date & Time: ${formatKarachiDateTime(updated.slotTime)}\n\nView your booking: ${FRONTEND_URL}/appointments`,
      "BOOKING_CONFIRMED"
    ).catch((err) => console.error(`[BOOKING] Failed to send confirmation WhatsApp for ${updated.id}:`, err));

    // Confirms back to the salon that the client has, in turn, been notified —
    // closes the loop on their own side instead of leaving them to wonder.
    sendWhatsAppMessage(
      updated.salon.whatsapp,
      `✅ *Client Notified*\n\n${updated.client.name} has been notified that you accepted their booking.\n\n🧾 Service(s): ${serviceNamesList(updated)}\n🗓️ Date & Time: ${formatKarachiDateTime(updated.slotTime)}\n\nView your bookings: ${FRONTEND_URL}/parlour/bookings`,
      "BOOKING_CONFIRMED_SALON_ACK"
    ).catch((err) => console.error(`[BOOKING] Failed to send client-notified WhatsApp for ${updated.id}:`, err));
  } else if (status === "CANCELLED") {
    sendWhatsAppMessage(
      updated.client.phone,
      `❌ *Booking Declined*\n\nSorry, *${updated.salon.name}* wasn't able to accept your booking for ${formatKarachiDateTime(updated.slotTime)}.\n\n🧾 Service(s): ${serviceNamesList(updated)}\n\nFind another salon: ${FRONTEND_URL}/find-parlour`,
      "BOOKING_DECLINED"
    ).catch((err) => console.error(`[BOOKING] Failed to send decline WhatsApp for ${updated.id}:`, err));
  } else if (status === "COMPLETED") {
    // "Mark as Arrived" on the parlour dashboard — the visit actually happened.
    sendWhatsAppMessage(
      updated.salon.whatsapp,
      `🎉 *Booking Completed!*\n\nCongratulations! You've successfully completed ${updated.client.name}'s booking.\n\n🧾 Service(s): ${serviceNamesList(updated)}\n💰 Total: Rs. ${updated.total}\n\nView your bookings: ${FRONTEND_URL}/parlour/bookings`,
      "BOOKING_COMPLETED_SALON"
    ).catch((err) => console.error(`[BOOKING] Failed to send completion WhatsApp (salon) for ${updated.id}:`, err));

    sendWhatsAppMessage(
      updated.client.phone,
      `🎉 *Congratulations!*\n\nYou've successfully received your service at *${updated.salon.name}*. We hope you loved it!\n\n⭐ Got a moment? Share your experience and help others choose:\n${FRONTEND_URL}/salon/${updated.salon.slug}\n\nThank you for choosing Findparlour!`,
      "BOOKING_COMPLETED_CLIENT"
    ).catch((err) => console.error(`[BOOKING] Failed to send completion WhatsApp (client) for ${updated.id}:`, err));
  }

  return toClientBooking(updated);
}
