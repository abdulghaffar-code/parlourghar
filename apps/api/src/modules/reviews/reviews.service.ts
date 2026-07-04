import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

export interface CreateReviewDto {
  salonId: string;
  rating: number;
  comment: string;
}

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async create(clientId: string, dto: CreateReviewDto) {
    const review = await this.prisma.review.create({
      data: { clientId, ...dto },
    });

    // Recalculate salon average rating
    const agg = await this.prisma.review.aggregate({
      where: { salonId: dto.salonId },
      _avg: { rating: true },
      _count: true,
    });

    await this.prisma.salon.update({
      where: { id: dto.salonId },
      data: {
        rating: agg._avg.rating ?? 0,
        totalReviews: agg._count,
      },
    });

    return review;
  }
}
