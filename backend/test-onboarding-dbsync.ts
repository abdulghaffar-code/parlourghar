/**
 * Tests the onboarding DB-sync feature end-to-end:
 *   1. Creates a throwaway SALON_OWNER + salon with FULL onboarding data
 *      (step 1 fields, portfolio images, working hours, brand assets,
 *      amenities, generator) directly in the DB.
 *   2. Logs in through the real /auth/login endpoint.
 *   3. Calls GET /onboarding/progress with the token.
 *   4. Verifies the response now includes the extended draft fields.
 *   5. Cleans up after itself.
 */
import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
const API = process.env.API_URL ?? "http://localhost:3004";

const email = `dbsync.test.${Date.now()}@example.com`;
const password = "Test@12345";

async function main() {
  console.log("── Setting up test salon owner ─────────────────────────────");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name: "DB Sync Test Owner",
      email,
      phone: "+923001112233",
      passwordHash,
      role: "SALON_OWNER",
      isEmailVerified: true,
      area: "Gulshan",
    },
  });

  const salon = await prisma.salon.create({
    data: {
      ownerId: user.id,
      slug: `dbsync-test-${Date.now()}`,
      name: "DB Sync Test Salon",
      area: "Gulshan",
      address: "Plot 42, Main Rashid Minhas Road",
      ownerName: "DB Sync Test Owner",
      whatsapp: "+923001112233",
      contactEmail: email,
      onboardingStep: 3,
      onboardingStatus: "APPROVED",
      coverBannerUrl: "https://example.com/cover.jpg",
      logoUrl: "https://example.com/logo.png",
      videoTourUrl: "https://example.com/tour.mp4",
      amenities: ["AC", "WIFI"],
      hasBackupGenerator: true,
      generatorType: "SOLAR",
      portfolioImages: {
        create: [
          { imageUrl: "https://example.com/p1.jpg", category: "Hair Art", order: 0 },
          { imageUrl: "https://example.com/p2.jpg", category: "Bridal Makeup", order: 1 },
        ],
      },
      workingHours: {
        create: [
          { dayOfWeek: 0, openTime: "10:00", closeTime: "20:00", isOffDay: true },
          { dayOfWeek: 1, openTime: "09:00", closeTime: "21:00", isOffDay: false },
        ],
      },
    },
    include: { portfolioImages: true, workingHours: true },
  });
  console.log(`Created test salon "${salon.name}" (${salon.id})`);

  console.log("── Logging in through /auth/login ───────────────────────────");
  const loginRes = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!loginRes.ok) {
    throw new Error(`Login failed: ${loginRes.status} ${await loginRes.text()}`);
  }
  const { tokens } = (await loginRes.json()) as { tokens: { accessToken: string } };
  console.log("Login OK — token received");

  console.log("── Calling GET /onboarding/progress ─────────────────────────");
  const res = await fetch(`${API}/onboarding/progress`, {
    headers: { Authorization: `Bearer ${tokens.accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`getProgress failed: ${res.status} ${await res.text()}`);
  }
  const progress = (await res.json()) as Record<string, any>;

  // ─── Assertions ──────────────────────────────────────────────────────────
  const checks: Array<[string, boolean]> = [
    ["id", !!progress.id],
    ["name", progress.name === "DB Sync Test Salon"],
    ["area", progress.area === "Gulshan"],
    ["address", progress.address === "Plot 42, Main Rashid Minhas Road"],
    ["ownerName", progress.ownerName === "DB Sync Test Owner"],
    ["whatsapp", progress.whatsapp === "+923001112233"],
    ["contactEmail", progress.contactEmail === email],
    ["onboardingStep", progress.onboardingStep === 3],
    ["onboardingStatus", progress.onboardingStatus === "APPROVED"],
    ["coverBannerUrl", progress.coverBannerUrl === "https://example.com/cover.jpg"],
    ["logoUrl", progress.logoUrl === "https://example.com/logo.png"],
    ["videoTourUrl", progress.videoTourUrl === "https://example.com/tour.mp4"],
    ["amenities", Array.isArray(progress.amenities) && progress.amenities.includes("AC")],
    ["hasBackupGenerator", progress.hasBackupGenerator === true],
    ["generatorType", progress.generatorType === "SOLAR"],
    ["portfolioImages (2)", Array.isArray(progress.portfolioImages) && progress.portfolioImages.length === 2],
    ["workingHours (2)", Array.isArray(progress.workingHours) && progress.workingHours.length === 2],
  ];

  console.log("\n── Results ──────────────────────────────────────────────────");
  let allPass = true;
  for (const [name, ok] of checks) {
    console.log(`  ${ok ? "✅" : "❌"} ${name}`);
    if (!ok) allPass = false;
  }
  console.log(progress.portfolioImages?.length ? `  📸 portfolioImages: ${JSON.stringify(progress.portfolioImages)}` : "");
  console.log(progress.workingHours?.length ? `  🕐 workingHours: ${JSON.stringify(progress.workingHours)}` : "");

  console.log("\n" + (allPass ? "✅ ALL CHECKS PASSED — DB-sync returns the extended fields." : "❌ SOME CHECKS FAILED — see above."));

  return allPass;
}

main()
  .then(async (ok) => {
    // Cleanup: salon first (cascades portfolio/working hours), then the user.
    await prisma.$transaction([
      prisma.salon.deleteMany({ where: { ownerId: (await prisma.user.findUnique({ where: { email } }))?.id ?? "" } }),
      prisma.user.deleteMany({ where: { email } }),
    ]);
    console.log("🧹 Cleanup done.");
    await prisma.$disconnect();
    process.exit(ok ? 0 : 1);
  })
  .catch(async (e) => {
    console.error("❌ Test error:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
