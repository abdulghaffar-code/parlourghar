import { prisma } from "../../lib/prisma";
import { ConflictError } from "../../common/app-error";

export async function list(clientId: string) {
  return prisma.favorite.findMany({
    where: { clientId },
    include: { salon: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function add(clientId: string, dto: { salonId?: string; stylistId?: string }) {
  try {
    return await prisma.favorite.create({
      data: { clientId, ...dto },
      include: { salon: true },
    });
  } catch {
    throw new ConflictError("Already in favorites");
  }
}

export async function remove(id: string, clientId: string) {
  await prisma.favorite.deleteMany({ where: { id, clientId } });
  return { success: true };
}
