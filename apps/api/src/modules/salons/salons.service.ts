import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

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

@Injectable()
export class SalonsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: SalonFilters = {}) {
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
      this.prisma.salon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { rating: "desc" },
      }),
      this.prisma.salon.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findFeatured() {
    return this.prisma.salon.findMany({
      where: { isVerified: true },
      orderBy: { rating: "desc" },
      take: 3,
    });
  }

  async findBySlug(slug: string) {
    const salon = await this.prisma.salon.findUnique({ where: { slug } });
    if (!salon) throw new NotFoundException(`Salon '${slug}' not found`);
    return salon;
  }

  async getServices(salonId: string) {
    return this.prisma.service.findMany({
      where: { salonId },
      orderBy: { category: "asc" },
    });
  }

  async getReviews(salonId: string) {
    return this.prisma.review.findMany({
      where: { salonId },
      include: {
        client: { select: { name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }
}
