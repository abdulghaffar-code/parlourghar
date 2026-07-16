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
