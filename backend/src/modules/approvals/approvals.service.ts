import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";
import { NotFoundError } from "../../common/app-error";

export function listPending() {
  return prisma.salon.findMany({
    where: { onboardingStatus: "PENDING_REVIEW" },
    orderBy: { updatedAt: "asc" },
    select: { id: true, name: true, area: true, onboardingStatus: true, onboardingStep: true, createdAt: true },
  });
}

export async function getOne(id: string) {
  const salon = await prisma.salon.findUnique({
    where: { id },
    include: {
      services: { select: { name: true, price: true, category: true }, take: 10 },
      portfolioImages: { select: { imageUrl: true, category: true }, orderBy: { order: "asc" } },
    },
  });
  if (!salon) throw new NotFoundError("Salon not found");
  return salon;
}

export async function approve(id: string, adminId: string) {
  const salon = await prisma.salon.update({
    where: { id },
    data: { onboardingStatus: "APPROVED", isVerified: true, status: "ACTIVE" },
  });
  await auditLog({
    actorId: adminId,
    actorRole: "ADMIN",
    actionCategory: "APPROVAL",
    description: `Salon "${salon.name}" approved and whitelisted`,
  });
  return salon;
}

export async function reject(id: string, adminId: string, note: string) {
  const salon = await prisma.salon.update({
    where: { id },
    data: { onboardingStatus: "REJECTED", flagReason: note },
  });
  await auditLog({
    actorId: adminId,
    actorRole: "ADMIN",
    actionCategory: "APPROVAL",
    description: `Salon "${salon.name}" rejected — ${note}`,
  });
  return salon;
}
