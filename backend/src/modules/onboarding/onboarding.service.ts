import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";

export async function getProgress(ownerId: string) {
  return prisma.salon.findUnique({
    where: { ownerId },
    select: {
      id: true, onboardingStep: true, onboardingStatus: true,
      name: true, area: true, address: true, ownerName: true,
      whatsapp: true, contactEmail: true,
    },
  });
}

export async function saveStep1(ownerId: string, data: any) {
  const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now();
  return prisma.salon.upsert({
    where: { ownerId },
    create: {
      ownerId, slug,
      name: data.name, area: data.area, ownerName: data.ownerName,
      address: data.address, whatsapp: data.whatsapp, contactEmail: data.contactEmail,
      onboardingStep: 2,
    },
    update: {
      name: data.name, area: data.area, ownerName: data.ownerName,
      address: data.address, whatsapp: data.whatsapp, contactEmail: data.contactEmail,
      onboardingStep: 2,
    },
  });
}

export async function saveStep2(ownerId: string, data: any) {
  const salon = await prisma.salon.findUnique({ where: { ownerId } });
  if (!salon) throw new NotFoundError("Salon not found. Complete step 1 first.");
  return prisma.salon.update({
    where: { id: salon.id },
    data: {
      cnicNumber: data.cnicNumber,
      cnicFrontUrl: data.cnicFrontUrl,
      cnicBackUrl: data.cnicBackUrl,
      ntnCertUrl: data.ntnCertUrl,
      onboardingStep: 3,
    },
  });
}

export async function saveStep3(ownerId: string, data: any) {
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
      onboardingStep: 4,
    },
  });
}

export async function saveStep4(ownerId: string, data: any) {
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

  return prisma.salon.update({
    where: { id: salon.id },
    data: {
      amenities: data.amenities ?? [],
      hasBackupGenerator: data.hasBackupGenerator ?? false,
      generatorType: data.generatorType,
      onboardingStatus: "PENDING_REVIEW",
      onboardingStep: 4,
    },
  });
}
