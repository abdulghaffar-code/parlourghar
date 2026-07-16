import { prisma } from "../../lib/prisma";

export async function findAll() {
  return prisma.offer.findMany({
    where: { expiresAt: { gt: new Date() } },
    orderBy: { expiresAt: "asc" },
  });
}
