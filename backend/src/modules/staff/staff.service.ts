import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";

async function getSalonId(ownerId: string): Promise<string> {
  const salon = await prisma.salon.findFirst({ where: { ownerId }, select: { id: true } });
  if (!salon) throw new NotFoundError("Salon not found");
  return salon.id;
}

export async function list(ownerId: string) {
  const salonId = await getSalonId(ownerId);
  return prisma.stylist.findMany({ where: { salonId }, orderBy: { name: "asc" } });
}

export async function create(ownerId: string, data: { name: string; title?: string; avatarUrl?: string }) {
  const salonId = await getSalonId(ownerId);
  return prisma.stylist.create({ data: { salonId, name: data.name, title: data.title ?? "", avatarUrl: data.avatarUrl } });
}

export async function update(
  ownerId: string,
  stylistId: string,
  data: { name?: string; title?: string; avatarUrl?: string; status?: string }
) {
  const salonId = await getSalonId(ownerId);
  const stylist = await prisma.stylist.findFirst({ where: { id: stylistId, salonId } });
  if (!stylist) throw new NotFoundError("Stylist not found");
  return prisma.stylist.update({ where: { id: stylistId }, data: { ...(data as any) } });
}

export async function remove(ownerId: string, stylistId: string) {
  const salonId = await getSalonId(ownerId);
  const stylist = await prisma.stylist.findFirst({ where: { id: stylistId, salonId } });
  if (!stylist) throw new NotFoundError("Stylist not found");
  await prisma.stylist.delete({ where: { id: stylistId } });
  return { success: true };
}

export async function getSchedule(ownerId: string) {
  const salonId = await getSalonId(ownerId);
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86400000);

  return prisma.staffSchedule.findMany({
    where: { staff: { salonId }, date: { gte: todayStart, lt: todayEnd } },
    include: { staff: { select: { name: true, title: true, status: true } } },
    orderBy: { startTime: "asc" },
  });
}
