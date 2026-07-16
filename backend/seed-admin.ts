import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Admin@12345", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@parlourghar.com" },
    update: { role: "ADMIN" as any, passwordHash },
    create: {
      name: "ParlourGhar Admin",
      email: "admin@parlourghar.com",
      phone: "+923001111111",
      passwordHash,
      role: "ADMIN" as any,
    },
  });
  console.log("Admin created:", admin.email, "| Role:", admin.role);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
