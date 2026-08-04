import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as bcrypt from "bcrypt";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@parlourghar.com";
  const password = process.env.ADMIN_PASSWORD || "Admin@12345";
  
  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN" as any, passwordHash, isEmailVerified: true },
    create: {
      name: "ParlourGhar Admin",
      email,
      phone: "+923001111111",
      passwordHash,
      role: "ADMIN" as any,
      isEmailVerified: true,
    },
  });
  console.log("Admin created:", admin.email, "| Role:", admin.role);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
