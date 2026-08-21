import { prisma } from "../../lib/prisma";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../common/app-error";
import { recomputeSalonRating } from "../../lib/salon-rating";

export interface CreateReviewDto {
  salonId: string;
  bookingId: string;
  rating: number;
  comment: string;
}

/**
 * Clients may review a parlour once per COMPLETED booking there (not once
 * ever per salon) — visiting the same salon again after already reviewing
 * an earlier visit unlocks a fresh review for the new one.
 */
export async function create(clientId: string, dto: CreateReviewDto) {
  if (!Number.isInteger(dto.rating) || dto.rating < 1 || dto.rating > 5) {
    throw new BadRequestError("Rating must be between 1 and 5");
  }
  if (!dto.comment?.trim() || dto.comment.trim().length < 10) {
    throw new BadRequestError("Please write at least 10 characters of feedback");
  }
  if (!dto.bookingId) {
    throw new BadRequestError("A completed booking is required to leave a review.");
  }

  const salon = await prisma.salon.findUnique({
    where: { id: dto.salonId },
    select: { id: true },
  });
  if (!salon) throw new NotFoundError("Salon not found");

  const completedBooking = await prisma.booking.findFirst({
    where: { id: dto.bookingId, clientId, salonId: dto.salonId, status: "COMPLETED" },
    select: { id: true },
  });
  if (!completedBooking) {
    throw new ForbiddenError(
      "You can only review your own completed booking at this parlour."
    );
  }

  const existing = await prisma.review.findUnique({
    where: { bookingId: dto.bookingId },
    select: { id: true },
  });
  if (existing) {
    throw new BadRequestError("You've already reviewed this booking.");
  }

  const review = await prisma.review.create({
    data: {
      clientId,
      salonId: dto.salonId,
      bookingId: dto.bookingId,
      rating: dto.rating,
      comment: dto.comment.trim(),
      // Every new review is pending admin approval — it only starts showing
      // on the salon page / homepage once an admin unhides it in
      // /admin/reviews (see admin-reviews.service.ts setHidden()).
      hidden: true,
    },
  });

  // Deliberately not recomputing the salon's aggregate rating here — a
  // pending (hidden) review shouldn't move the public rating until an admin
  // approves it. setHidden() recomputes once it's unhidden.

  return review;
}

/**
 * A client's own previously-submitted reviews, newest first, with salon
 * info. Deliberately NOT filtered by `hidden` — a client should still see
 * their own review history even if an admin hid it from everyone else, and
 * the reviews page relies on this to know a booking already has a review
 * (hidden or not) before offering to "review" it again.
 */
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
    bookingId: r.bookingId,
    salonName: r.salon.name,
    salonSlug: r.salon.slug,
    salonArea: r.salon.area,
    rating: r.rating,
    comment: r.comment,
    merchantReply: r.merchantReply,
    hidden: r.hidden,
    createdAt: r.createdAt,
  }));
}

/** Latest reviews across the platform (for the homepage "Client Love" section). */
export async function findLatest(limit = 6) {
  const reviews = await prisma.review.findMany({
    where: { hidden: false },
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
