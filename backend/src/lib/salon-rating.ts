import { prisma } from "./prisma";

/**
 * Recomputes a salon's public rating/totalReviews from its non-hidden
 * reviews. Call this after any review create/hide/unhide/delete so the
 * salon's public rating never counts a moderated-away review.
 */
export async function recomputeSalonRating(salonId: string) {
  const agg = await prisma.review.aggregate({
    where: { salonId, hidden: false },
    _avg: { rating: true },
    _count: true,
  });
  await prisma.salon.update({
    where: { id: salonId },
    data: { rating: agg._avg.rating ?? 0, totalReviews: agg._count },
  });
}
