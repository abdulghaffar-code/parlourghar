import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";
import { emitSalonStatus } from "../../realtime/io";

async function getSalon(ownerId: string) {
  return prisma.salon.findFirst({ where: { ownerId } });
}

async function getSalonId(ownerId: string): Promise<string> {
  const salon = await getSalon(ownerId);
  if (!salon) throw new NotFoundError("Salon not found");
  return salon.id;
}

export async function getStats(ownerId: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return { monthlyEarnings: 0, sittingsCompleted: 0, upcomingToday: 0, rating: 0 };

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86400000);

  const [completed, upcomingToday, ratingAgg] = await Promise.all([
    prisma.booking.findMany({
      where: { salonId: salon.id, status: "COMPLETED", createdAt: { gte: monthStart } },
      select: { total: true },
    }),
    prisma.booking.count({
      where: { salonId: salon.id, status: { in: ["CONFIRMED", "PENDING"] }, slotTime: { gte: todayStart, lt: todayEnd } },
    }),
    prisma.review.aggregate({ where: { salonId: salon.id }, _avg: { rating: true }, _count: true }),
  ]);

  return {
    monthlyEarnings: completed.reduce((sum, b) => sum + (b.total ?? 0), 0),
    sittingsCompleted: completed.length,
    upcomingToday,
    rating: ratingAgg._avg.rating ?? 0,
    reviewCount: ratingAgg._count,
  };
}

export async function getTodaySchedule(ownerId: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return [];

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86400000);

  return prisma.booking.findMany({
    where: { salonId: salon.id, slotTime: { gte: todayStart, lt: todayEnd }, status: { not: "CANCELLED" } },
    include: {
      client: { select: { name: true, phone: true } },
      stylist: { select: { name: true } },
      services: { include: { service: { select: { name: true, durationMins: true } } } },
    },
    orderBy: { slotTime: "asc" },
  });
}

export async function getClients(ownerId: string, search?: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return [];

  const bookings = await prisma.booking.findMany({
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
    if (!clientMap.has(c.id)) clientMap.set(c.id, { ...c, bookingCount: 0 });
    clientMap.get(c.id)!.bookingCount++;
  }

  return Array.from(clientMap.values());
}

export async function getBookings(ownerId: string, status?: string) {
  const salon = await getSalon(ownerId);
  if (!salon) return [];

  return prisma.booking.findMany({
    where: { salonId: salon.id, ...(status ? { status: status as any } : {}) },
    include: {
      client: { select: { name: true, phone: true } },
      stylist: { select: { name: true } },
      services: { include: { service: { select: { name: true, price: true, durationMins: true } } } },
    },
    orderBy: { slotTime: "desc" },
    take: 50,
  });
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
