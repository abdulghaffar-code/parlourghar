-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "groupId" TEXT;

-- CreateIndex
CREATE INDEX "bookings_groupId_idx" ON "bookings"("groupId");

