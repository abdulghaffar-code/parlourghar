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
  await prisma.user.update({
    where: { id: u.id },
    data: { isEmailVerified: true, otpHash: null, otpExpiresAt: null },
  });
  console.log("verified", u.email);
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
