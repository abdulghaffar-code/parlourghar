import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";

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

  const where: Record<string, unknown> = {};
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
    prisma.salon.findMany({ where, skip, take: limit, orderBy: { rating: "desc" } }),
    prisma.salon.count({ where }),
  ]);

  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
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
      WHERE ("lat" <> 0 OR "lng" <> 0)
    ) AS s
    WHERE s.distance_km <= ${radiusKm}
    ORDER BY s.distance_km ASC
  `;

  return rows.map((r) => ({ ...r, distance_km: Number(r.distance_km) }));
}

export async function findFeatured() {
  return prisma.salon.findMany({
    where: { isVerified: true },
    orderBy: { rating: "desc" },
    take: 3,
  });
}

export async function findBySlug(slug: string) {
  const salon = await prisma.salon.findUnique({ where: { slug } });
  if (!salon) throw new NotFoundError(`Salon '${slug}' not found`);
  return salon;
}

export async function getServices(salonId: string) {
  return prisma.service.findMany({ where: { salonId }, orderBy: { category: "asc" } });
}

export async function getReviews(salonId: string) {
  return prisma.review.findMany({
    where: { salonId },
    include: { client: { select: { name: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
  });
}
