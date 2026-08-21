import { prisma } from "../../lib/prisma";
import { BadRequestError, NotFoundError } from "../../common/app-error";
import { assertValidLatLng } from "../../lib/geo";
import { emitBookingNew, emitSalonStatus } from "../../realtime/io";
import { computeSalonCompleteness, type SalonCompleteness } from "../../lib/salon-completeness";
import { sendWhatsAppMessage, formatKarachiDateTime } from "../../lib/whatsapp";
import type { BookingStatus } from "../../generated/prisma/client";

async function getSalon(ownerId: string) {
  return prisma.salon.findFirst({ where: { ownerId } });
}

async function getSalonId(ownerId: string): Promise<string> {
  const salon = await getSalon(ownerId);
  if (!salon) throw new NotFoundError("Salon not found");
  return salon.id;
}

// ─── Merchant-facing booking serialization ───────────────────────────────────
// The parlour dashboard UI reads flat fields (clientName / clientPhone /
// stylistName / serviceNames) while Prisma stores related records nested
// (client: { name }, services: [{ service: { name } }]). This mapper bridges
// the two so the dashboard renders real names instead of fallbacks.
interface MerchantRawService {
  service: { name: string; price?: number; durationMins?: number };
}

interface MerchantRawBooking {
  id: string;
  bookingRef: string;
  clientId: string;
  salonId: string;
  stylistId: string | null;
  slotTime: Date;
  status: BookingStatus;
  notes: string | null;
  subtotal: number;
  serviceFee: number;
  discount: number;
  total: number;
  customServiceName?: string | null;
  customServicePrice?: number | null;
  paymentStatus?: string | null;
  source?: string;
  groupId?: string | null;
  createdAt: Date;
  client?: { name: string; phone: string | null } | null;
  stylist?: { name: string } | null;
  services?: MerchantRawService[];
}

function toMerchantBooking(b: MerchantRawBooking) {
  const serviceNames = (b.services ?? []).map((s) => s.service.name);
  if (b.customServiceName) serviceNames.push(b.customServiceName);
  return {
    id: b.id,
    bookingRef: b.bookingRef,
    clientId: b.clientId,
    clientName: b.client?.name ?? undefined,
    clientPhone: b.client?.phone ?? undefined,
    salonId: b.salonId,
    stylistId: b.stylistId ?? undefined,
    stylistName: b.stylist?.name ?? undefined,
    slotTime: b.slotTime.toISOString(),
    status: b.status,
    notes: b.notes ?? undefined,
    subtotal: b.subtotal,
    serviceFee: b.serviceFee,
    discount: b.discount,
    total: b.total,
    paymentStatus: b.paymentStatus ?? undefined,
    source: b.source ?? "CLIENT",
    groupId: b.groupId ?? undefined,
    serviceNames,
    createdAt: b.createdAt.toISOString(),
  };
}

export async function getStats(ownerId: string) {
  const salon = await getSalon(ownerId);
  if (!salon) {
    return {
      salonName: null,
      isAcceptingBookings: false,
      monthlyEarnings: 0,
      earningsChange: 0,
      sittingsCompleted: 0,
      upcomingToday: 0,
      nextSlotTime: null,
      overallRating: 0,
      totalReviews: 0,
    };
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86400000);

  // Aggregates instead of loading every row into Node and summing in JS
  // (the old code fetched ALL completed bookings for the month).
  const [monthAgg, prevMonthAgg, upcomingToday, nextSlot, ratingAgg] = await Promise.all([
    prisma.booking.aggregate({
      where: { salonId: salon.id, status: "COMPLETED", createdAt: { gte: monthStart } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.booking.aggregate({
      where: { salonId: salon.id, status: "COMPLETED", createdAt: { gte: prevMonthStart, lt: monthStart } },
      _sum: { total: true },
    }),
    prisma.booking.count({
      where: { salonId: salon.id, status: { in: ["CONFIRMED", "PENDING"] }, slotTime: { gte: todayStart, lt: todayEnd } },
    }),
    prisma.booking.findFirst({
      where: { salonId: salon.id, status: { in: ["CONFIRMED", "PENDING"] }, slotTime: { gte: now } },
      orderBy: { slotTime: "asc" },
      select: { slotTime: true },
    }),
    // hidden: false — a review still pending admin approval (or one an
    // admin hid) shouldn't skew the owner's overview rating/count, same as
    // every other public-facing rating on the platform.
    prisma.review.aggregate({ where: { salonId: salon.id, hidden: false }, _avg: { rating: true }, _count: true }),
  ]);

  const monthlyEarnings = monthAgg._sum.total ?? 0;
  const prevEarnings = prevMonthAgg._sum.total ?? 0;
  const earningsChange = prevEarnings > 0 ? Math.round(((monthlyEarnings - prevEarnings) / prevEarnings) * 100) : 0;

  return {
    salonName: salon.name,
    ownerName: salon.ownerName,
    isAcceptingBookings: salon.isAcceptingBookings,
    monthlyEarnings,
    earningsChange,
    sittingsCompleted: monthAgg._count,
    upcomingToday,
    nextSlotTime: nextSlot?.slotTime.toISOString() ?? null,
    overallRating: ratingAgg._avg.rating ?? 0,
    totalReviews: ratingAgg._count,
  };
}

export async function getTodaySchedule(ownerId: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return [];

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86400000);

  const bookings = await prisma.booking.findMany({
    where: { salonId: salon.id, slotTime: { gte: todayStart, lt: todayEnd }, status: { not: "CANCELLED" } },
    include: {
      client: { select: { name: true, phone: true } },
      stylist: { select: { name: true } },
      services: { include: { service: { select: { name: true, durationMins: true } } } },
    },
    orderBy: { slotTime: "asc" },
    take: 50,
  });
  return bookings.map(toMerchantBooking);
}

export async function getClients(ownerId: string, search?: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return [];

  const clients = await prisma.user.findMany({
    where: {
      bookings: { some: { salonId: salon.id } },
      ...(search
        ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { phone: { contains: search } }] }
        : {}),
    },
    select: {
      id: true,
      name: true,
      phone: true,
      area: true,
      _count: { select: { bookings: { where: { salonId: salon.id } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100, // Reasonable limit for the UI
  });

  return clients.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    area: c.area,
    bookingCount: c._count.bookings,
  }));
}

export async function getBookings(ownerId: string, status?: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return [];

  const bookings = await prisma.booking.findMany({
    where: { salonId: salon.id, ...(status ? { status: status as BookingStatus } : {}) },
    include: {
      client: { select: { name: true, phone: true } },
      stylist: { select: { name: true } },
      services: { include: { service: { select: { name: true, price: true, durationMins: true } } } },
    },
    // Newest request first — this is the merchant's booking inbox, so it
    // should read like one (most recently made) rather than ordering by
    // the appointment's own slot time (which can put a booking made seconds
    // ago below one made last week just because its slot is further out).
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return bookings.map(toMerchantBooking);
}

/**
 * Working hours + already-taken slots for a given day — powers the "Add
 * Custom Booking" date/time picker so it can grey out slots that are
 * already booked instead of letting the owner double-book a walk-in.
 */
export async function getBookingAvailability(ownerId: string, date: string) {
  const salon = await getSalon(ownerId);
  if (!salon || !date) {
    return { openTime: "10:00", closeTime: "20:00", isOffDay: false, bookedSlots: [] as string[] };
  }

  const dayStart = new Date(`${date}T00:00:00`);
  if (Number.isNaN(dayStart.getTime())) throw new BadRequestError("Invalid date");
  const dayEnd = new Date(dayStart.getTime() + 86_400_000);
  const dayOfWeek = dayStart.getDay();

  const [workingHours, bookings] = await Promise.all([
    prisma.salonWorkingHours.findUnique({
      where: { salonId_dayOfWeek: { salonId: salon.id, dayOfWeek } },
    }),
    prisma.booking.findMany({
      where: { salonId: salon.id, slotTime: { gte: dayStart, lt: dayEnd }, status: { not: "CANCELLED" } },
      select: { slotTime: true },
    }),
  ]);

  const bookedSlots = bookings.map(
    (b) => `${String(b.slotTime.getHours()).padStart(2, "0")}:${String(b.slotTime.getMinutes()).padStart(2, "0")}`
  );

  return {
    openTime: workingHours?.openTime ?? "10:00",
    closeTime: workingHours?.closeTime ?? "20:00",
    isOffDay: workingHours?.isOffDay ?? false,
    bookedSlots,
  };
}

interface CreateManualBookingInput {
  clientName: string;
  clientPhone?: string;
  serviceIds?: string[];
  customServiceName?: string;
  customServicePrice?: number;
  slotTime: string;
  discount?: number;
  paymentStatus?: string;
  notes?: string;
  // Set by the "Add Custom Booking" modal when the owner records more than
  // one person in a single walk-in party — the same client-generated id on
  // every person's create call ties their rows together for the grouped
  // "party of N" card, matching how the client-facing wizard does it.
  groupId?: string;
}

/** Finds or creates a lightweight guest account for a walk-in client, keyed by phone. */
async function upsertGuestClient(clientName: string, clientPhone?: string) {
  const name = clientName.trim();
  const digits = (clientPhone ?? "").replace(/\D/g, "");
  // No phone → nothing to dedupe on, so each walk-in gets its own guest row.
  const email = digits
    ? `walkin-${digits}@guest.parlourghar.internal`
    : `walkin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@guest.parlourghar.internal`;

  return prisma.user.upsert({
    where: { email },
    update: { name, phone: clientPhone || undefined },
    create: { name, phone: clientPhone || undefined, email, role: "CLIENT", isEmailVerified: true },
  });
}

/** Salon owner manually recording a walk-in / offline booking (Parlour Panel → "Add Custom Booking"). */
export async function createManualBooking(ownerId: string, dto: CreateManualBookingInput) {
  const salon = await getSalon(ownerId);
  if (!salon) throw new NotFoundError("Salon not found");

  if (!dto.clientName?.trim()) throw new BadRequestError("Customer name is required.");
  const slotTime = new Date(dto.slotTime);
  if (Number.isNaN(slotTime.getTime())) throw new BadRequestError("Invalid date/time.");

  const serviceIds = [...new Set(dto.serviceIds ?? [])];
  const hasCustomService = Boolean(dto.customServiceName?.trim());
  if (serviceIds.length === 0 && !hasCustomService) {
    throw new BadRequestError("Select a service or add a custom service.");
  }

  const services = serviceIds.length
    ? await prisma.service.findMany({ where: { id: { in: serviceIds }, salonId: salon.id } })
    : [];
  if (services.length !== serviceIds.length) {
    throw new BadRequestError("Some selected services are no longer available. Please refresh and try again.");
  }

  // One appointment slot per salon at a time — block double-booking a walk-in
  // into a slot a client (or another walk-in) already holds.
  const conflict = await prisma.booking.findFirst({
    where: { salonId: salon.id, slotTime, status: { not: "CANCELLED" } },
  });
  if (conflict) throw new BadRequestError("This time slot is already booked. Please choose another.");

  const customPrice = hasCustomService ? Math.max(0, dto.customServicePrice ?? 0) : 0;
  const subtotal = services.reduce((sum, s) => sum + s.price, 0) + customPrice;
  const discount = Math.max(0, Math.min(dto.discount ?? 0, subtotal));
  const total = subtotal - discount;

  const client = await upsertGuestClient(dto.clientName, dto.clientPhone);

  const booking = await prisma.booking.create({
    data: {
      clientId: client.id,
      salonId: salon.id,
      slotTime,
      status: "CONFIRMED",
      notes: dto.notes || undefined,
      subtotal,
      serviceFee: 0,
      discount,
      total,
      customServiceName: hasCustomService ? dto.customServiceName!.trim() : undefined,
      customServicePrice: hasCustomService ? customPrice : undefined,
      paymentStatus: dto.paymentStatus,
      source: "MANUAL",
      groupId: dto.groupId,
      services: services.length ? { create: services.map((s) => ({ serviceId: s.id })) } : undefined,
    },
    include: {
      client: { select: { name: true, phone: true } },
      stylist: { select: { name: true } },
      services: { include: { service: { select: { name: true, price: true, durationMins: true } } } },
    },
  });

  emitBookingNew(booking.salonId, booking);

  const merchantBooking = toMerchantBooking(booking);

  // Fire-and-forget WhatsApp to the number the owner just typed in. A manual
  // / walk-in booking is created already CONFIRMED (the owner is recording
  // it after the fact) — there's no separate PENDING→CONFIRMED "accept" step
  // like the client-booking flow has to hang a confirmation message off of,
  // so send it right here instead. "Mark as Arrived" later still fires the
  // completion WhatsApp via bookings.service.ts's updateStatus(), since that
  // reads the same client.phone regardless of how the booking was created.
  if (dto.clientPhone?.trim()) {
    sendWhatsAppMessage(
      dto.clientPhone,
      `✅ *Booking Confirmed!*\n\nYour appointment at *${salon.name}* has been recorded.\n\n🧾 Service(s): ${merchantBooking.serviceNames.join(", ") || "—"}\n🗓️ Date & Time: ${formatKarachiDateTime(booking.slotTime)}\n💰 Total: Rs. ${booking.total}\n\nSee you soon!`,
      "BOOKING_MANUAL_CONFIRMED"
    ).catch((err) => console.error(`[BOOKING] Failed to send manual-booking confirmation WhatsApp for ${booking.id}:`, err));
  }

  return merchantBooking;
}

/** Powers the Parlour Panel's "complete your profile" banner + reminder. */
export async function getCompleteness(ownerId: string): Promise<SalonCompleteness> {
  const salon = await getSalon(ownerId);
  if (!salon) {
    return { location: false, media: false, services: false, staff: false, isComplete: false };
  }
  return computeSalonCompleteness(salon, salon.id);
}

export async function getServices(ownerId: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return [];
  return prisma.service.findMany({ where: { salonId: salon.id }, orderBy: { name: "asc" } });
}

export async function createService(
  ownerId: string,
  data: { name: string; category: string; durationMins: number; price: number; promoPercent?: number }
) {
  const salonId = await getSalonId(ownerId);
  return prisma.service.create({
    data: { salonId, name: data.name, category: data.category, durationMins: data.durationMins, price: data.price, promoPercent: data.promoPercent },
  });
}

export async function updateService(
  ownerId: string,
  serviceId: string,
  data: { name?: string; category?: string; durationMins?: number; price?: number; promoPercent?: number }
) {
  const salonId = await getSalonId(ownerId);
  const service = await prisma.service.findFirst({ where: { id: serviceId, salonId } });
  if (!service) throw new NotFoundError("Service not found");
  return prisma.service.update({ where: { id: serviceId }, data });
}

export async function removeService(ownerId: string, serviceId: string) {
  const salonId = await getSalonId(ownerId);
  const service = await prisma.service.findFirst({ where: { id: serviceId, salonId } });
  if (!service) throw new NotFoundError("Service not found");
  await prisma.service.delete({ where: { id: serviceId } });
  return { success: true };
}

export async function updateServicePrice(ownerId: string, serviceId: string, price: number) {
  const salonId = await getSalonId(ownerId);
  const service = await prisma.service.findFirst({ where: { id: serviceId, salonId } });
  if (!service) throw new NotFoundError("Service not found");
  return prisma.service.update({ where: { id: serviceId }, data: { price } });
}

export async function getOffers(ownerId: string) {
  const salonId = await getSalonId(ownerId);
  return prisma.offer.findMany({ where: { salonId }, orderBy: { createdAt: "desc" } });
}

export async function createOffer(
  ownerId: string,
  data: {
    title: string;
    description: string;
    couponCode: string;
    discountPercent: number;
    originalPrice: number;
    discountedPrice: number;
    durationMins: number;
    expiresAt: string;
    imageUrl: string;
    badge?: string;
  }
) {
  const salonId = await getSalonId(ownerId);
  return prisma.offer.create({
    data: {
      salonId,
      title: data.title,
      description: data.description,
      couponCode: data.couponCode,
      discountPercent: data.discountPercent,
      originalPrice: data.originalPrice,
      discountedPrice: data.discountedPrice,
      durationMins: data.durationMins,
      expiresAt: new Date(data.expiresAt),
      imageUrl: data.imageUrl,
      badge: data.badge,
    },
  });
}

export async function updateOffer(
  ownerId: string,
  offerId: string,
  data: {
    title?: string;
    description?: string;
    couponCode?: string;
    discountPercent?: number;
    originalPrice?: number;
    discountedPrice?: number;
    durationMins?: number;
    expiresAt?: string;
    imageUrl?: string;
    badge?: string;
  }
) {
  const salonId = await getSalonId(ownerId);
  const offer = await prisma.offer.findFirst({ where: { id: offerId, salonId } });
  if (!offer) throw new NotFoundError("Offer not found");
  return prisma.offer.update({
    where: { id: offerId },
    data: { ...data, expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined },
  });
}

export async function removeOffer(ownerId: string, offerId: string) {
  const salonId = await getSalonId(ownerId);
  const offer = await prisma.offer.findFirst({ where: { id: offerId, salonId } });
  if (!offer) throw new NotFoundError("Offer not found");
  await prisma.offer.delete({ where: { id: offerId } });
  return { success: true };
}

export async function getReviews(ownerId: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return [];
  return prisma.review.findMany({
    // Admin-hidden reviews stay invisible on the parlour's own dashboard too
    // — an owner shouldn't see (or be able to reply to) a review the admin
    // has moderated away.
    where: { salonId: salon.id, hidden: false },
    include: { client: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
}

// ─── Media (brand assets + portfolio gallery) ─────────────────────────────────
// The parlour media page reads/writes the cover banner, logo and portfolio
// gallery. The banner/logo live on the Salon row (uploaded during onboarding
// step 2), while the gallery maps 1:1 onto SalonPortfolioImage rows.

export async function getMedia(ownerId: string) {
  const salon = await getSalon(ownerId);
  if (!salon) {
    return { coverBannerUrl: "", logoUrl: "", about: "", galleryImages: [] };
  }
  const portfolioImages = await prisma.salonPortfolioImage.findMany({
    where: { salonId: salon.id },
    orderBy: { order: "asc" },
    select: { imageUrl: true },
  });
  return {
    coverBannerUrl: salon.coverBannerUrl ?? "",
    logoUrl: salon.logoUrl ?? "",
    about: salon.about ?? "",
    galleryImages: portfolioImages.map((p) => p.imageUrl),
  };
}

export async function updateMedia(
  ownerId: string,
  data: { coverBannerUrl?: string; logoUrl?: string; about?: string; galleryImages?: string[] }
) {
  const salon = await getSalon(ownerId);
  if (!salon) throw new NotFoundError("Salon not found");

  // Replace the gallery wholesale (UI edits slot-based entries) and patch the
  // banner/logo/about scalars in one transaction so a partial failure can't
  // leave the pieces out of sync.
  await prisma.$transaction([
    prisma.salon.update({
      where: { id: salon.id },
      data: {
        coverBannerUrl: data.coverBannerUrl ?? salon.coverBannerUrl,
        logoUrl: data.logoUrl ?? salon.logoUrl,
        about: data.about ?? salon.about,
      },
    }),
    ...(data.galleryImages !== undefined
      ? [
          prisma.salonPortfolioImage.deleteMany({ where: { salonId: salon.id } }),
          prisma.salonPortfolioImage.createMany({
            data: data.galleryImages
              .filter(Boolean)
              .map((imageUrl, order) => ({ salonId: salon.id, imageUrl, category: "", order })),
          }),
        ]
      : []),
  ]);

  return getMedia(ownerId);
}

// ─── Portal settings (business contact + weekly hours) ───────────────────────
// The settings page saves the business contact numbers (Salon.whatsapp +
// Salon.phone — often different lines) and a per-day working schedule
// (SalonWorkingHours rows, same shape onboarding step 3 writes).

export async function getSettings(ownerId: string) {
  const salon = await getSalon(ownerId);
  if (!salon) {
    return { contactNumber: "", phone: "", workingHours: [], area: "", address: "", lat: undefined, lng: undefined };
  }
  const workingHours = await prisma.salonWorkingHours.findMany({
    where: { salonId: salon.id },
    orderBy: { dayOfWeek: "asc" },
  });
  return {
    contactNumber: salon.whatsapp ?? "",
    phone: salon.phone ?? "",
    area: salon.area ?? "",
    address: salon.address ?? "",
    // 0 is the unset default — surface it as "no pin yet" instead of a
    // literal (0, 0) location so the settings map doesn't start on null island.
    lat: salon.lat || undefined,
    lng: salon.lng || undefined,
    workingHours: workingHours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      openTime: h.openTime,
      closeTime: h.closeTime,
      isOffDay: h.isOffDay,
    })),
  };
}

export async function updateSettings(
  ownerId: string,
  data: {
    contactNumber?: string;
    phone?: string;
    area?: string;
    address?: string;
    lat?: number;
    lng?: number;
    workingHours?: Array<{ dayOfWeek: number; openTime: string; closeTime: string; isOffDay: boolean }>;
  }
) {
  const salon = await getSalon(ownerId);
  if (!salon) throw new NotFoundError("Salon not found");
  assertValidLatLng(data.lat, data.lng);

  await prisma.$transaction([
    prisma.salon.update({
      where: { id: salon.id },
      data: {
        whatsapp: data.contactNumber ?? salon.whatsapp,
        phone: data.phone ?? salon.phone,
        area: data.area ?? salon.area,
        address: data.address ?? salon.address,
        // Only overwrite the pin when a real coordinate came through —
        // never let an unset field reset an already-saved location to 0.
        lat: typeof data.lat === "number" ? data.lat : salon.lat,
        lng: typeof data.lng === "number" ? data.lng : salon.lng,
      },
    }),
    ...(data.workingHours !== undefined
      ? [
          prisma.salonWorkingHours.deleteMany({ where: { salonId: salon.id } }),
          prisma.salonWorkingHours.createMany({
            data: data.workingHours.map((h) => ({
              salonId: salon.id,
              dayOfWeek: h.dayOfWeek,
              openTime: h.openTime,
              closeTime: h.closeTime,
              isOffDay: h.isOffDay,
            })),
          }),
        ]
      : []),
  ]);

  return getSettings(ownerId);
}

export async function toggleAcceptingBookings(ownerId: string, value: boolean) {
  const salon = await getSalon(ownerId);
  if (!salon) return null;
  const updated = await prisma.salon.update({
    where: { id: salon.id },
    data: { isAcceptingBookings: value },
    select: { id: true, isAcceptingBookings: true },
  });

  // Broadcast to the live map so open/busy badges update without refresh
  emitSalonStatus({ salonId: updated.id, isAcceptingBookings: updated.isAcceptingBookings });

  return updated;
}
