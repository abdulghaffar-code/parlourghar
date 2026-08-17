import { prisma } from "../../lib/prisma";

/**
 * Platform-wide settings (key/value), e.g. platform name, support contact,
 * maintenance mode. V1 free platform — no payments, just operational settings.
 */
export const DEFAULT_SETTINGS: Record<string, { value: string; description: string }> = {
  platformName: { value: "Findparlour", description: "Public platform name" },
  supportEmail: { value: "support@parlourghar.com", description: "Support / contact email shown across the platform" },
  supportPhone: { value: "+92 300 0000000", description: "Support hotline" },
  defaultCity: { value: "Karachi", description: "Default city for maps and onboarding" },
  maintenanceMode: { value: "false", description: "When true, temporarily suspends public access" },
};

export async function getAll() {
  const rows = await prisma.platformSetting.findMany();
  const map = new Map(rows.map((r) => [r.key, r]));

  // Seed any defaults that don't exist yet so the API always returns a full set.
  const missing = Object.entries(DEFAULT_SETTINGS).filter(([key]) => !map.has(key));
  if (missing.length) {
    await prisma.platformSetting.createMany({
      data: missing.map(([key, def]) => ({
        key,
        value: def.value,
        description: def.description,
      })),
      skipDuplicates: true,
    });
    const fresh = await prisma.platformSetting.findMany();
    const freshMap = new Map(fresh.map((r) => [r.key, r]));
    return freshMap;
  }

  return map;
}

export async function updateAll(updates: Record<string, string>) {
  const allowed = Object.keys(DEFAULT_SETTINGS);
  const entries = Object.entries(updates).filter(([key]) => allowed.includes(key));

  for (const [key, value] of entries) {
    const def = DEFAULT_SETTINGS[key];
    await prisma.platformSetting.upsert({
      where: { key },
      create: { key, value: String(value), description: def.description },
      update: { value: String(value) },
    });
  }

  return getAll();
}
