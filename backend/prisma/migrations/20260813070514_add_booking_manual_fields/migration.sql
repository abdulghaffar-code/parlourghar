-- CreateEnum
CREATE TYPE "BookingSource" AS ENUM ('CLIENT', 'MANUAL');

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "customServiceName" TEXT,
ADD COLUMN     "customServicePrice" DOUBLE PRECISION,
ADD COLUMN     "paymentStatus" TEXT,
ADD COLUMN     "source" "BookingSource" NOT NULL DEFAULT 'CLIENT';
