import { prisma } from "../../lib/prisma";

/**
 * Reviews Management (formerly Audit Logs): lists every parlour that has
 * received client reviews, with a per-parlour breakdown of which clients
 * reviewed, their star rating, and their text feedback.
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
    const avg = s.reviews.length
      ? s.reviews.reduce((a, r) => a + r.rating, 0) / s.reviews.length
      : 0;
    return {
      salonId: s.id,
      salonName: s.name,
      salonSlug: s.slug,
      area: s.area,
      status: s.status,
      totalReviews: s._count.reviews,
      averageRating: Number(avg.toFixed(1)),
      reviews: s.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        merchantReply: r.merchantReply,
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
