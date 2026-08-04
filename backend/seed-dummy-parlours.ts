// One-off import: registers each row of dummy_parlours.csv as a SALON_OWNER
// user + their onboarded Salon + parsed Service list. Idempotent (safe to
// re-run) — upserts by email/ownerId, replaces the salon's services each run.
import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as bcrypt from "bcryptjs";
import * as fs from "fs";
import * as path from "path";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const CSV_PATH = process.argv[2] ?? path.resolve(__dirname, "../../../dummy_parlours.csv");

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else { inQuotes = false; }
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { fields.push(cur); cur = ""; }
      else cur += ch;
    }
  }
  fields.push(cur);
  return fields;
}

function slugify(name: string, id: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return `${base}-${id}`;
}

function inferCategory(serviceName: string): string {
  const n = serviceName.toLowerCase();
  if (n.includes("mehendi") || n.includes("bridal") || n.includes("engagement") || n.includes("party makeup")) return "Bridal Makeup";
  if (n.includes("hair")) return "Hair Care";
  if (n.includes("nail") || n.includes("acrylic") || n.includes("manicure") || n.includes("pedicure")) return "Nails";
  if (n.includes("facial") || n.includes("hydra") || n.includes("microdermabrasion") || n.includes("cleansing")) return "Facial & Spa";
  return "Other";
}

interface ParsedService { name: string; price: number; durationMins: number }

function parseServices(summary: string): ParsedService[] {
  return summary.split(";").map((s) => s.trim()).filter(Boolean).map((entry) => {
    const match = entry.match(/^(.*)\s\(PKR\s*([\d,]+),\s*(\d+)min\)$/);
    if (!match) throw new Error(`Could not parse service entry: "${entry}"`);
    return {
      name: match[1].trim(),
      price: Number(match[2].replace(/,/g, "")),
      durationMins: Number(match[3]),
    };
  });
}

async function main() {
  const raw = fs.readFileSync(CSV_PATH, "utf-8");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const header = parseCsvLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row: Record<string, string> = {};
    header.forEach((key, i) => { row[key] = values[i] ?? ""; });
    return row;
  });

  console.log(`Parsed ${rows.length} rows from ${CSV_PATH}`);

  let created = 0;
  let updated = 0;

  for (const row of rows) {
    const email = row.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(row.password, 10);
    const amenities = row.amenities.split(";").map((a) => a.trim()).filter(Boolean);
    const hasBackupGenerator = row.has_backup_generator.trim().toLowerCase() === "true";
    const services = parseServices(row.services_summary);
    const startingPrice = services.length ? Math.min(...services.map((s) => s.price)) : 0;
    const onboardingStatus = row.onboarding_status.trim() as
      "DRAFT" | "PENDING_REVIEW" | "APPROVED" | "REJECTED";

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        name: row.owner_full_name,
        phone: row.whatsapp_contact,
        area: row.area,
        passwordHash,
        role: "SALON_OWNER",
        isEmailVerified: true,
      },
      create: {
        name: row.owner_full_name,
        email,
        phone: row.whatsapp_contact,
        area: row.area,
        passwordHash,
        role: "SALON_OWNER",
        isEmailVerified: true,
      },
    });

    const existingSalon = await prisma.salon.findUnique({ where: { ownerId: user.id } });

    const salonData = {
      name: row.salon_name,
      area: row.district_zone || row.area,
      address: row.physical_address,
      amenities,
      hasBackupGenerator,
      generatorType: hasBackupGenerator ? row.generator_type || null : null,
      isFemaleOnly: amenities.some((a) => a.toLowerCase().includes("female only staff")),
      hasParking: amenities.some((a) => a.toLowerCase().includes("valet parking")),
      rating: Number(row.rating),
      startingPrice,
      onboardingStatus,
      onboardingStep: onboardingStatus === "DRAFT" ? 2 : 4,
      isVerified: onboardingStatus === "APPROVED",
      ownerName: row.owner_full_name,
      whatsapp: row.whatsapp_contact,
      contactEmail: email,
    };

    const salon = existingSalon
      ? await prisma.salon.update({ where: { id: existingSalon.id }, data: salonData })
      : await prisma.salon.create({
          data: { ...salonData, slug: slugify(row.salon_name, row.id), ownerId: user.id },
        });

    existingSalon ? updated++ : created++;

    // Replace this salon's services each run (idempotent re-import).
    await prisma.service.deleteMany({ where: { salonId: salon.id } });
    if (services.length) {
      await prisma.service.createMany({
        data: services.map((s) => ({
          salonId: salon.id,
          name: s.name,
          category: inferCategory(s.name),
          price: s.price,
          durationMins: s.durationMins,
        })),
      });
    }
  }

  console.log(`Done. Salons created: ${created}, updated: ${updated}.`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
