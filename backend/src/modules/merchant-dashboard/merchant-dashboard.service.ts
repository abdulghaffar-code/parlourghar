import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";
import { assertValidLatLng } from "../../lib/geo";
import { emitSalonStatus } from "../../realtime/io";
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
  createdAt: Date;
  client?: { name: string; phone: string | null } | null;
  stylist?: { name: string } | null;
  services?: MerchantRawService[];
}

function toMerchantBooking(b: MerchantRawBooking) {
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
    serviceNames: (b.services ?? []).map((s) => s.service.name),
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
    prisma.review.aggregate({ where: { salonId: salon.id }, _avg: { rating: true }, _count: true }),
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
    orderBy: { slotTime: "desc" },
    take: 50,
  });
  return bookings.map(toMerchantBooking);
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
    where: { salonId: salon.id },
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
