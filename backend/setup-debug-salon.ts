import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const u = await prisma.user.findFirst({ where: { email: { startsWith: "debug" } } });
  if (!u) {
    console.log("no debug user");
    return;
  }
  const existing = await prisma.salon.findUnique({ where: { ownerId: u.id } });
  if (existing) {
    console.log("salon exists", existing.slug);
    return;
  }
  const salon = await prisma.salon.create({
    data: {
      ownerId: u.id,
      slug: `debug-salon-${u.id.slice(-6)}`,
      name: "Debug Salon",
      area: "Gulshan",
      address: "Street 1",
      ownerName: "Debug Owner",
      whatsapp: "+92300123456",
      contactEmail: u.email,
      onboardingStatus: "APPROVED",
      onboardingStep: 4,
    },
  });
  console.log("salon created", salon.slug);
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
