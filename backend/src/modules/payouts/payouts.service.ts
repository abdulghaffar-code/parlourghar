import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";

async function getSalon(ownerId: string) {
  const salon = await prisma.salon.findFirst({ where: { ownerId } });
  if (!salon) throw new NotFoundError("Salon not found");
  return salon;
}

export async function getSettings(ownerId: string) {
  const salon = await getSalon(ownerId);
  const settings = await prisma.payoutSettings.findUnique({ where: { salonId: salon.id } });
  return settings ?? { salonId: salon.id, codEnabled: true, bankName: null, accountNumber: null };
}

export async function updateSettings(ownerId: string, data: { codEnabled?: boolean; bankName?: string; accountNumber?: string }) {
  const salon = await getSalon(ownerId);
  return prisma.payoutSettings.upsert({
    where: { salonId: salon.id },
    create: { salonId: salon.id, ...data },
    update: { ...data },
  });
}

export async function getAlerts(ownerId: string) {
  const salon = await getSalon(ownerId);
  return prisma.platformAlert.findMany({ where: { salonId: salon.id }, orderBy: { createdAt: "desc" }, take: 20 });
}

export async function markAlertsRead(ownerId: string) {
  const salon = await getSalon(ownerId);
  await prisma.platformAlert.updateMany({ where: { salonId: salon.id, isRead: false }, data: { isRead: true } });
  return { success: true };
}

export async function toggleEmergencyShutdown(ownerId: string, value: boolean) {
  const salon = await getSalon(ownerId);
  return prisma.salon.update({
    where: { id: salon.id },
    data: { isEmergencyShutdown: value, isAcceptingBookings: value ? false : undefined },
    select: { id: true, isEmergencyShutdown: true, isAcceptingBookings: true },
  });
}
