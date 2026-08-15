import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";
import { recomputeSalonRating } from "../../lib/salon-rating";
import { emitReviewModerated } from "../../realtime/io";

/**
 * Reviews Management (formerly Audit Logs): lists every parlour that has
 * received client reviews, with a per-parlour breakdown of which clients
 * reviewed, their star rating, and their text feedback. Includes hidden
 * reviews (with a `hidden` flag) so admins can find and unhide them.
 */
export async function listReviews() {
  const salons = await prisma.salon.findMany({
    where: { reviews: { some: {} } },
    include: {
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { client: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      },
      _count: { select: { reviews: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return salons.map((s) => {
    // The summary stats (count + average) only reflect what's actually
    // public, matching the salon's own public rating.
    const visible = s.reviews.filter((r) => !r.hidden);
    const avg = visible.length
      ? visible.reduce((a, r) => a + r.rating, 0) / visible.length
      : 0;
    return {
      salonId: s.id,
      salonName: s.name,
      salonSlug: s.slug,
      area: s.area,
      status: s.status,
      totalReviews: visible.length,
      averageRating: Number(avg.toFixed(1)),
      reviews: s.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        merchantReply: r.merchantReply,
        hidden: r.hidden,
        createdAt: r.createdAt,
        client: {
          id: r.client.id,
          name: r.client.name,
          email: r.client.email,
          avatarUrl: r.client.avatarUrl,
        },
      })),
    };
  });
}

/** Hides or unhides a review from every public/client surface. */
export async function setHidden(reviewId: string, hidden: boolean) {
  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { salonId: true } });
  if (!review) throw new NotFoundError("Review not found");

  const updated = await prisma.review.update({ where: { id: reviewId }, data: { hidden } });
  await recomputeSalonRating(review.salonId);
  emitReviewModerated({ salonId: review.salonId });
  return updated;
}

/** Permanently removes a review. */
export async function deleteReview(reviewId: string) {
  const review = await prisma.review.findUnique({ where: { id: reviewId }, select: { salonId: true } });
  if (!review) throw new NotFoundError("Review not found");

  await prisma.review.delete({ where: { id: reviewId } });
  await recomputeSalonRating(review.salonId);
  emitReviewModerated({ salonId: review.salonId });
  return { success: true };
}
