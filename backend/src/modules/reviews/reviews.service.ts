import { prisma } from "../../lib/prisma";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../common/app-error";

export interface CreateReviewDto {
  salonId: string;
  rating: number;
  comment: string;
}

/**
 * Clients may only review a parlour after a COMPLETED booking at that salon
 * (per product requirement: "Only after a completed booking").
 */
export async function create(clientId: string, dto: CreateReviewDto) {
  if (!Number.isInteger(dto.rating) || dto.rating < 1 || dto.rating > 5) {
    throw new BadRequestError("Rating must be between 1 and 5");
  }
  if (!dto.comment?.trim() || dto.comment.trim().length < 10) {
    throw new BadRequestError("Please write at least 10 characters of feedback");
  }

  const salon = await prisma.salon.findUnique({
    where: { id: dto.salonId },
    select: { id: true },
  });
  if (!salon) throw new NotFoundError("Salon not found");

  const completedBooking = await prisma.booking.findFirst({
    where: { clientId, salonId: dto.salonId, status: "COMPLETED" },
    select: { id: true },
  });
  if (!completedBooking) {
    throw new ForbiddenError(
      "You can only review a parlour after completing a booking there."
    );
  }

  const existing = await prisma.review.findFirst({
    where: { clientId, salonId: dto.salonId },
    select: { id: true },
  });
  if (existing) {
    throw new BadRequestError("You have already reviewed this parlour.");
  }

  const review = await prisma.review.create({
    data: { clientId, salonId: dto.salonId, rating: dto.rating, comment: dto.comment.trim() },
  });

  // Recompute the salon's aggregate rating from real reviews.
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

/** A client's own previously-submitted reviews, newest first, with salon info. */
export async function findMy(clientId: string) {
  const reviews = await prisma.review.findMany({
    where: { clientId },
    include: {
      salon: { select: { id: true, name: true, slug: true, area: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return reviews.map((r) => ({
    id: r.id,
    salonId: r.salonId,
    salonName: r.salon.name,
    salonSlug: r.salon.slug,
    salonArea: r.salon.area,
    rating: r.rating,
    comment: r.comment,
    merchantReply: r.merchantReply,
    createdAt: r.createdAt,
  }));
}

/** Latest reviews across the platform (for the homepage "Client Love" section). */
export async function findLatest(limit = 6) {
  const reviews = await prisma.review.findMany({
    take: Math.min(Math.max(limit, 1), 20),
    include: {
      client: { select: { name: true, avatarUrl: true } },
      salon: { select: { name: true, area: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return reviews.map((r) => ({
    id: r.id,
    clientName: r.client.name,
    clientAvatar: r.client.avatarUrl,
    salonName: r.salon.name,
    salonArea: r.salon.area,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt,
  }));
}

/** Salon owner writes a public reply to a review on their own salon. */
export async function reply(reviewId: string, ownerId: string, merchantReply: string) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    include: { salon: { select: { ownerId: true } } },
  });
  if (!review) throw new NotFoundError("Review not found");
  if (review.salon.ownerId !== ownerId) {
    throw new ForbiddenError("Cannot reply to a review on another owner's salon");
  }
  if (!merchantReply?.trim()) throw new BadRequestError("Reply cannot be empty");

  return prisma.review.update({
    where: { id: reviewId },
    data: { merchantReply: merchantReply.trim() },
  });
}
