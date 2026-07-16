import { prisma } from "../../lib/prisma";

export interface CreateReviewDto {
  salonId: string;
  rating: number;
  comment: string;
}

export async function create(clientId: string, dto: CreateReviewDto) {
  const review = await prisma.review.create({ data: { clientId, ...dto } });

  const agg = await prisma.review.aggregate({
    where: { salonId: dto.salonId },
    _avg: { rating: true },
    _count: true,
  });

  await prisma.salon.update({
    where: { id: dto.salonId },
    data: { rating: agg._avg.rating ?? 0, totalReviews: agg._count },
  });

  return review;
}
