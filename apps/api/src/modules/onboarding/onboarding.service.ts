import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class OnboardingService {
  constructor(private prisma: PrismaService) {}

  async getProgress(ownerId: string) {
    return this.prisma.salon.findUnique({
      where: { ownerId },
      select: {
        id: true, onboardingStep: true, onboardingStatus: true,
        name: true, area: true, address: true, ownerName: true,
        whatsapp: true, contactEmail: true,
      },
    });
  }

  async saveStep1(ownerId: string, data: any) {
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now();
    return this.prisma.salon.upsert({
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

  async saveStep2(ownerId: string, data: any) {
    const salon = await this.prisma.salon.findUnique({ where: { ownerId } });
    if (!salon) throw new NotFoundException("Salon not found. Complete step 1 first.");
    return this.prisma.salon.update({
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

  async saveStep3(ownerId: string, data: any) {
    const salon = await this.prisma.salon.findUnique({ where: { ownerId } });
    if (!salon) throw new NotFoundException("Salon not found.");

    // Upsert portfolio images
    if (data.portfolioImages?.length) {
      await this.prisma.salonPortfolioImage.deleteMany({ where: { salonId: salon.id } });
      await this.prisma.salonPortfolioImage.createMany({
        data: data.portfolioImages.map((img: any, order: number) => ({
          salonId: salon.id, imageUrl: img.imageUrl, category: img.category, order,
        })),
      });
    }

    return this.prisma.salon.update({
      where: { id: salon.id },
      data: {
        coverBannerUrl: data.coverBannerUrl,
        logoUrl: data.logoUrl,
        videoTourUrl: data.videoTourUrl,
        onboardingStep: 4,
      },
    });
  }

  async saveStep4(ownerId: string, data: any) {
    const salon = await this.prisma.salon.findUnique({ where: { ownerId } });
    if (!salon) throw new NotFoundException("Salon not found.");

    // Upsert working hours
    if (data.workingHours?.length) {
      await this.prisma.salonWorkingHours.deleteMany({ where: { salonId: salon.id } });
      await this.prisma.salonWorkingHours.createMany({
        data: data.workingHours.map((h: any) => ({
          salonId: salon.id,
          dayOfWeek: h.dayOfWeek,
          openTime: h.openTime,
          closeTime: h.closeTime,
          isOffDay: h.isOffDay,
        })),
      });
    }

    return this.prisma.salon.update({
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
}
