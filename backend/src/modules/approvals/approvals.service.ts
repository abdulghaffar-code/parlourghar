import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";
import { NotFoundError } from "../../common/app-error";
import { sendApprovalNotifications } from "./notifications.service";

export function listPending() {
  return prisma.salon.findMany({
    where: { onboardingStatus: "PENDING_REVIEW" },
    orderBy: { updatedAt: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      area: true,
      ownerName: true,
      contactEmail: true,
      coverBannerUrl: true,
      onboardingStatus: true,
      onboardingStep: true,
      createdAt: true,
    },
  });
}

const DETAIL_INCLUDE = {
  services: { select: { name: true, price: true, category: true }, take: 10, orderBy: { createdAt: "asc" as const } },
  portfolioImages: { select: { imageUrl: true, category: true }, orderBy: { order: "asc" as const } },
  workingHours: { orderBy: { dayOfWeek: "asc" as const } },
};

export async function getOne(id: string) {
  const salon = await prisma.salon.findUnique({
    where: { id },
    include: DETAIL_INCLUDE,
  });
  if (!salon) throw new NotFoundError("Salon not found");
  return salon;
}

export async function getOneBySlug(slug: string) {
  const salon = await prisma.salon.findUnique({
    where: { slug },
    include: DETAIL_INCLUDE,
  });
  if (!salon) throw new NotFoundError("Salon not found");
  return salon;
}

export async function approve(id: string, adminId: string) {
  const salon = await prisma.salon.update({
    where: { id },
    data: { onboardingStatus: "APPROVED", isVerified: true, status: "ACTIVE" },
  });

  // Fetch the salon owner details for sending notifications
  const owner = await prisma.user.findUnique({
    where: { id: salon.ownerId },
    select: { name: true, email: true, phone: true },
  });

  if (owner) {
    // Fire-and-forget: don't block the approval if notification fails
    sendApprovalNotifications({
      ownerName: owner.name,
      ownerEmail: owner.email,
      ownerPhone: owner.phone,
      salonName: salon.name,
      salonSlug: salon.slug,
    }).catch((err) => {
      console.error(`[APPROVAL] Failed to send notifications for salon "${salon.name}":`, err);
    });
  }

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
    description: `Salon "${salon.name}" rejected: ${note}`,
  });
  return salon;
}
