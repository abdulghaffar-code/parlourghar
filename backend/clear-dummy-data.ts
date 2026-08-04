import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Deleting all dummy data...");
  
  await prisma.auditLogEntry.deleteMany({});
  await prisma.broadcastMessage.deleteMany({});
  await prisma.disputeMessage.deleteMany({});
  await prisma.dispute.deleteMany({});
  await prisma.bookingService.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.favorite.deleteMany({});
  await prisma.supportTicket.deleteMany({});
  await prisma.salonPortfolioImage.deleteMany({});
  await prisma.salonWorkingHours.deleteMany({});
  await prisma.service.deleteMany({});
  await prisma.staffSchedule.deleteMany({});
  await prisma.stylist.deleteMany({});
  await prisma.payoutSettings.deleteMany({});
  await prisma.platformAlert.deleteMany({});
  await prisma.offer.deleteMany({});
  await prisma.salon.deleteMany({});
  
  // Delete all users except ADMIN
  await prisma.user.deleteMany({ where: { role: { not: "ADMIN" } } });
  
  console.log("All dummy data deleted successfully. Only ADMIN users remain.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
