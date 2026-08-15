import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";
import { assertValidLatLng } from "../../lib/geo";
import { sendWhatsAppSubmitted } from "../approvals/notifications.service";

export async function getProgress(ownerId: string) {
  return prisma.salon.findUnique({
    where: { ownerId },
    select: {
      id: true, onboardingStep: true, onboardingStatus: true,
      name: true, area: true, address: true, ownerName: true,
      whatsapp: true, contactEmail: true, lat: true, lng: true,
      // Step 2 + 3 draft fields, so the wizard can be re-hydrated from the DB
      // (e.g. when the owner opens it from a different browser/device).
      coverBannerUrl: true, logoUrl: true, videoTourUrl: true, about: true,
      amenities: true, hasBackupGenerator: true, generatorType: true,
      portfolioImages: {
        select: { imageUrl: true, category: true },
        orderBy: { order: "asc" },
      },
      workingHours: {
        select: { dayOfWeek: true, openTime: true, closeTime: true, isOffDay: true },
        orderBy: { dayOfWeek: "asc" },
      },
    },
  });
}

export async function saveStep1(ownerId: string, data: any) {
  const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now();
  // Coordinates picked in the Step 1 location map — optional (a typed custom
  // address that failed geocoding has none), so `undefined` here means
  // "leave the column alone" rather than resetting it to 0 on every save.
  assertValidLatLng(data.lat, data.lng);
  const lat = typeof data.lat === "number" ? data.lat : undefined;
  const lng = typeof data.lng === "number" ? data.lng : undefined;
  return prisma.salon.upsert({
    where: { ownerId },
    create: {
      ownerId, slug,
      name: data.name, area: data.area, ownerName: data.ownerName,
      address: data.address, whatsapp: data.whatsapp, contactEmail: data.contactEmail,
      lat, lng,
      onboardingStep: 2,
    },
    update: {
      name: data.name, area: data.area, ownerName: data.ownerName,
      address: data.address, whatsapp: data.whatsapp, contactEmail: data.contactEmail,
      lat, lng,
      onboardingStep: 2,
    },
  });
}

export async function saveStep2(ownerId: string, data: any) {
  const salon = await prisma.salon.findUnique({ where: { ownerId } });
  if (!salon) throw new NotFoundError("Salon not found.");

  if (data.portfolioImages?.length) {
    await prisma.salonPortfolioImage.deleteMany({ where: { salonId: salon.id } });
    await prisma.salonPortfolioImage.createMany({
      data: data.portfolioImages.map((img: any, order: number) => ({
        salonId: salon.id, imageUrl: img.imageUrl, category: img.category, order,
      })),
    });
  }

  return prisma.salon.update({
    where: { id: salon.id },
    data: {
      coverBannerUrl: data.coverBannerUrl,
      logoUrl: data.logoUrl,
      videoTourUrl: data.videoTourUrl,
      about: data.about,
      onboardingStep: 3,
    },
  });
}

export async function saveStep3(ownerId: string, data: any) {
  const salon = await prisma.salon.findUnique({ where: { ownerId } });
  if (!salon) throw new NotFoundError("Salon not found.");

  if (data.workingHours?.length) {
    await prisma.salonWorkingHours.deleteMany({ where: { salonId: salon.id } });
    await prisma.salonWorkingHours.createMany({
      data: data.workingHours.map((h: any) => ({
        salonId: salon.id,
        dayOfWeek: h.dayOfWeek,
        openTime: h.openTime,
        closeTime: h.closeTime,
        isOffDay: h.isOffDay,
      })),
    });
  }

  const updated = await prisma.salon.update({
    where: { id: salon.id },
    data: {
      amenities: data.amenities ?? [],
      hasBackupGenerator: data.hasBackupGenerator ?? false,
      generatorType: data.generatorType,
      onboardingStatus: "PENDING_REVIEW",
      onboardingStep: 3,
    },
  });

  // Registration is now complete and sitting in the admin queue — let the
  // owner know on WhatsApp right away rather than leaving them wondering.
  // Fire-and-forget: a notification hiccup must never block the submission.
  sendWhatsAppSubmitted({
    ownerName: updated.ownerName ?? "there",
    ownerEmail: updated.contactEmail ?? "",
    ownerPhone: updated.whatsapp,
    salonName: updated.name,
    salonSlug: updated.slug,
  }).catch((err) => console.error("[ONBOARDING] Failed to send submitted WhatsApp notice:", err));

  return updated;
}
