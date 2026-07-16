/*
  Warnings:

  - Added the required column `updatedAt` to the `services` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "OnboardingStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "StaffStatus" AS ENUM ('OCCUPIED', 'AVAILABLE', 'ON_BREAK');

-- AlterTable
ALTER TABLE "salons" ADD COLUMN     "cnicBackUrl" TEXT,
ADD COLUMN     "cnicFrontUrl" TEXT,
ADD COLUMN     "cnicNumber" TEXT,
ADD COLUMN     "contactEmail" TEXT,
ADD COLUMN     "coverBannerUrl" TEXT,
ADD COLUMN     "generatorType" TEXT,
ADD COLUMN     "isAcceptingBookings" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isEmergencyShutdown" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "ntnCertUrl" TEXT,
ADD COLUMN     "onboardingStatus" "OnboardingStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "onboardingStep" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "ownerName" TEXT,
ADD COLUMN     "videoTourUrl" TEXT,
ADD COLUMN     "whatsapp" TEXT,
ALTER COLUMN "area" SET DEFAULT '',
ALTER COLUMN "address" SET DEFAULT '',
ALTER COLUMN "lat" SET DEFAULT 0,
ALTER COLUMN "lng" SET DEFAULT 0,
ALTER COLUMN "coverImage" SET DEFAULT '',
ALTER COLUMN "operatingHours" SET DEFAULT '';

-- AlterTable
ALTER TABLE "services" ADD COLUMN     "promoPercent" DOUBLE PRECISION,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "stylists" ADD COLUMN     "currentBookingId" TEXT,
ADD COLUMN     "status" "StaffStatus" NOT NULL DEFAULT 'AVAILABLE';

-- CreateTable
CREATE TABLE "salon_portfolio_images" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "salon_portfolio_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "salon_working_hours" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "openTime" TEXT NOT NULL DEFAULT '10:00',
    "closeTime" TEXT NOT NULL DEFAULT '20:00',
    "isOffDay" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "salon_working_hours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_schedules" (
    "id" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "taskType" TEXT NOT NULL,
    "bookingId" TEXT,

    CONSTRAINT "staff_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_settings" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "codEnabled" BOOLEAN NOT NULL DEFAULT true,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payout_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_alerts" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "salon_working_hours_salonId_dayOfWeek_key" ON "salon_working_hours"("salonId", "dayOfWeek");

-- CreateIndex
CREATE UNIQUE INDEX "payout_settings_salonId_key" ON "payout_settings"("salonId");

-- AddForeignKey
ALTER TABLE "salon_portfolio_images" ADD CONSTRAINT "salon_portfolio_images_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salon_working_hours" ADD CONSTRAINT "salon_working_hours_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_schedules" ADD CONSTRAINT "staff_schedules_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "stylists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_settings" ADD CONSTRAINT "payout_settings_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_alerts" ADD CONSTRAINT "platform_alerts_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "salons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
