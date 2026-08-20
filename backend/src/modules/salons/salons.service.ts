import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";
import { SALON_COMPLETENESS_WHERE } from "../../lib/salon-completeness";

export interface SalonFilters {
  area?: string;
  service?: string;
  openNow?: boolean;
  hasBackupGenerator?: boolean;
  femaleOnly?: boolean;
  hasParking?: boolean;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export async function findAll(filters: SalonFilters = {}) {
  const { page = 1, limit = 10, ...rest } = filters;
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {
    onboardingStatus: "APPROVED",
    AND: SALON_COMPLETENESS_WHERE,
  };
  if (rest.area) where.area = { contains: rest.area, mode: "insensitive" };
  if (rest.openNow) where.isOpenNow = true;
  if (rest.hasBackupGenerator) where.hasBackupGenerator = true;
  if (rest.femaleOnly) where.isFemaleOnly = true;
  if (rest.hasParking) where.hasParking = true;
  if (rest.minPrice || rest.maxPrice) {
    where.startingPrice = {
      ...(rest.minPrice ? { gte: rest.minPrice } : {}),
      ...(rest.maxPrice ? { lte: rest.maxPrice } : {}),
    };
  }

  const [data, total] = await Promise.all([
    prisma.salon.findMany({
      where,
      skip,
      take: limit,
      orderBy: { rating: "desc" },
      // Needed so the booking wizard's date picker can block out days the
      // salon has marked off (Settings > Working Hours) — without this the
      // wizard silently falls back to zero closed days for every salon
      // listed here (find-parlour page).
      include: {
        workingHours: {
          select: { dayOfWeek: true, openTime: true, closeTime: true, isOffDay: true },
          orderBy: { dayOfWeek: "asc" as const },
        },
      },
    }),
    prisma.salon.count({ where }),
  ]);

  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

/**
 * Every approved salon, no pagination — used to plot the default parlour
 * markers on the map even before the user runs a radius search.
 */
export async function findAllApproved() {
  return prisma.salon.findMany({
    where: { onboardingStatus: "APPROVED", AND: SALON_COMPLETENESS_WHERE },
    select: {
      id: true,
      name: true,
      lat: true,
      lng: true,
      isOpenNow: true,
      rating: true,
      coverImage: true,
      address: true,
      slug: true,
    },
    orderBy: { rating: "desc" },
  });
}

export interface NearbySalonRow {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  rating: number;
  totalReviews: number;
  coverImage: string;
  images: string[];
  amenities: string[];
  tags: string[];
  isFemaleOnly: boolean;
  hasParking: boolean;
  hasBackupGenerator: boolean;
  isVerified: boolean;
  isOpenNow: boolean;
  isAcceptingBookings: boolean;
  operatingHours: string;
  startingPrice: number;
  distance_km: number;
}

/**
 * Radius search using the Haversine great-circle formula directly on the
 * lat/lng columns — works on plain PostgreSQL (no PostGIS needed). Returns
 * salons within `radiusKm` of (lat, lng), nearest first, each with distance_km.
 * LEAST(1, …) guards acos() against tiny floating-point overshoots (NaN).
 */
export async function findNearby(lat: number, lng: number, radiusKm: number) {
  // Bounding box for pre-filtering to leverage composite index on (lat, lng)
  const latDelta = radiusKm / 111; // 1 degree of lat ~ 111km
  const lngDelta = radiusKm / (111 * Math.cos(lat * (Math.PI / 180)));
  
  const minLat = lat - latDelta;
  const maxLat = lat + latDelta;
  const minLng = lng - lngDelta;
  const maxLng = lng + lngDelta;

  const rows = await prisma.$queryRaw<NearbySalonRow[]>`
    SELECT * FROM (
      SELECT
        "id", "slug", "name", "area", "address", "lat", "lng", "rating",
        "totalReviews", "coverImage", "images", "amenities", "tags",
        "isFemaleOnly", "hasParking", "hasBackupGenerator", "isVerified",
        "isOpenNow", "isAcceptingBookings", "operatingHours", "startingPrice",
        ROUND(
          (6371 * acos(LEAST(1,
            cos(radians(${lat})) * cos(radians("lat")) *
              cos(radians("lng") - radians(${lng})) +
            sin(radians(${lat})) * sin(radians("lat"))
          )))::numeric,
          2
        )::float8 AS distance_km
      FROM "salons"
      WHERE "lat" BETWEEN ${minLat} AND ${maxLat}
        AND "lng" BETWEEN ${minLng} AND ${maxLng}
        AND "onboardingStatus" = 'APPROVED'
        -- Mirrors SALON_COMPLETENESS_WHERE (lib/salon-completeness.ts) — a
        -- raw query can't share that Prisma where-fragment, keep both in sync.
        AND "lat" <> 0 AND "lng" <> 0
        AND "logoUrl" IS NOT NULL AND "logoUrl" <> ''
        AND "coverBannerUrl" IS NOT NULL AND "coverBannerUrl" <> ''
        AND EXISTS (SELECT 1 FROM "services" WHERE "services"."salonId" = "salons"."id")
        AND EXISTS (SELECT 1 FROM "stylists" WHERE "stylists"."salonId" = "salons"."id")
    ) AS s
    WHERE s.distance_km <= ${radiusKm}
    ORDER BY s.distance_km ASC
  `;

  // The raw query above can't pull in the workingHours relation, so fetch it
  // separately for just these salons and merge it in — needed so the map
  // page's booking wizard can block out days the salon has marked off
  // (Settings > Working Hours), same as the plain list/detail endpoints.
  const workingHoursRows = rows.length
    ? await prisma.salonWorkingHours.findMany({
        where: { salonId: { in: rows.map((r) => r.id) } },
        select: { salonId: true, dayOfWeek: true, openTime: true, closeTime: true, isOffDay: true },
        orderBy: { dayOfWeek: "asc" },
      })
    : [];
  const hoursBySalon = new Map<string, typeof workingHoursRows>();
  for (const wh of workingHoursRows) {
    const arr = hoursBySalon.get(wh.salonId) ?? [];
    arr.push(wh);
    hoursBySalon.set(wh.salonId, arr);
  }

  return rows.map((r) => ({
    ...r,
    distance_km: Number(r.distance_km),
    workingHours: hoursBySalon.get(r.id) ?? [],
  }));
}

export async function findFeatured() {
  return prisma.salon.findMany({
    where: { onboardingStatus: "APPROVED", isVerified: true, AND: SALON_COMPLETENESS_WHERE },
    orderBy: { rating: "desc" },
    take: 3,
  });
}

export async function findBySlug(slug: string) {
  const salon = await prisma.salon.findFirst({
    where: { slug, onboardingStatus: "APPROVED", AND: SALON_COMPLETENESS_WHERE },
    include: {
      portfolioImages: { select: { imageUrl: true }, orderBy: { order: "asc" as const } },
      workingHours: {
        select: { dayOfWeek: true, openTime: true, closeTime: true, isOffDay: true },
        orderBy: { dayOfWeek: "asc" as const },
      },
    },
  });
  if (!salon) throw new NotFoundError(`Salon '${slug}' not found`);

  // Fire-and-forget page-view increment — never let a view-count write slow
  // down (or fail) the page load itself, but log rather than swallow a
  // failure silently forever.
  prisma.salon
    .update({ where: { id: salon.id }, data: { viewCount: { increment: 1 } } })
    .catch((err) => console.error(`[VIEW_COUNT] Failed to increment for salon ${salon.id}:`, err));

  // Flatten the portfolio relation into a galleryImages array the client UI
  // can render directly (falls back to generic images when empty), and pass
  // the per-day schedule through as-is for the "kis din kitne baje khulti
  // hai" hours grid on the detail page.
  const { portfolioImages, workingHours, ...rest } = salon;
  return {
    ...rest,
    // Optimistic +1 — reflects the increment just fired above without
    // waiting on a second round-trip read.
    viewCount: salon.viewCount + 1,
    galleryImages: portfolioImages.map((p) => p.imageUrl),
    workingHours,
  };
}

export async function getServices(salonId: string) {
  return prisma.service.findMany({ where: { salonId }, orderBy: { category: "asc" } });
}

/**
 * Public "meet the team" listing for a salon's detail page. The full
 * /staff module (create/update/schedule) is SALON_OWNER-only by design, so
 * visitors previously had no way to ever see staff — deliberately returning
 * only the public-safe fields here (no currentBookingId/schedule).
 */
export async function getStaff(salonId: string) {
  return prisma.stylist.findMany({
    where: { salonId },
    select: { id: true, name: true, title: true, avatarUrl: true },
    orderBy: { name: "asc" },
  });
}

/**
 * Which of this salon's time slots on `dateStr` (YYYY-MM-DD, the same local
 * wall-clock convention the booking wizard's own toIso() uses — no explicit
 * timezone conversion, matching how slotTime is stored) already have an
 * active booking — drives the booking wizard's Step 2 slot grid, so a client
 * can't even tap a slot someone else already holds. Cancelled bookings free
 * the slot back up. Bookings sharing a groupId aren't excluded here (unlike
 * the create-time guard) — this is a plain snapshot of what's already
 * committed in the DB, and none of an in-progress multi-person submission
 * exists yet while someone is still picking dates for it.
 */
export async function getBookedSlots(salonId: string, dateStr: string) {
  const dayStart = new Date(`${dateStr}T00:00:00`);
  const dayEnd = new Date(`${dateStr}T23:59:59.999`);
  const bookings = await prisma.booking.findMany({
    where: {
      salonId,
      slotTime: { gte: dayStart, lte: dayEnd },
      status: { not: "CANCELLED" },
    },
    select: { slotTime: true },
  });
  return bookings.map((b) => b.slotTime.toISOString());
}

export async function getReviews(salonId: string) {
  const reviews = await prisma.review.findMany({
    where: { salonId, hidden: false },
    include: { client: { select: { name: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
  });
  // Flatten the client onto the review so the frontend Review type works as-is.
  return reviews.map((r) => ({
    id: r.id,
    clientId: r.clientId,
    salonId: r.salonId,
    rating: r.rating,
    comment: r.comment,
    merchantReply: r.merchantReply,
    createdAt: r.createdAt,
    clientName: r.client.name,
    clientAvatar: r.client.avatarUrl ?? undefined,
  }));
}
