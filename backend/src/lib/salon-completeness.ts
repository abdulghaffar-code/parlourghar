import { prisma } from "./prisma";

export interface SalonCompleteness {
  location: boolean;
  media: boolean;
  services: boolean;
  staff: boolean;
  isComplete: boolean;
}

interface SalonForCompleteness {
  lat: number;
  lng: number;
  logoUrl: string | null;
  coverBannerUrl: string | null;
}

/**
 * A salon must have a real map pin, a logo + cover photo, at least one
 * service, and at least one staff member before it's considered "live" —
 * an approved-but-empty salon (no services to book, no photos, no pin)
 * would just be a broken page for a client to land on. Used both to drive
 * the Parlour Panel's completion banner and to gate public visibility
 * (see SALON_COMPLETENESS_WHERE below) — keep the two in sync.
 */
export async function computeSalonCompleteness(salon: SalonForCompleteness, salonId: string): Promise<SalonCompleteness> {
  const [servicesCount, staffCount] = await Promise.all([
    prisma.service.count({ where: { salonId } }),
    prisma.stylist.count({ where: { salonId } }),
  ]);
  const location = salon.lat !== 0 && salon.lng !== 0;
  const media = Boolean(salon.logoUrl) && Boolean(salon.coverBannerUrl);
  const services = servicesCount > 0;
  const staff = staffCount > 0;
  return { location, media, services, staff, isComplete: location && media && services && staff };
}

/**
 * Prisma `AND` conditions a salon must satisfy — on top of
 * `onboardingStatus: "APPROVED"` — to appear anywhere on the public site.
 * Mirrors computeSalonCompleteness's rules; the raw-SQL radius search in
 * salons.service.ts#findNearby duplicates these by hand (can't share a
 * Prisma where-fragment inside `$queryRaw`) — update both together.
 */
export const SALON_COMPLETENESS_WHERE = [
  { lat: { not: 0 } },
  { lng: { not: 0 } },
  { logoUrl: { not: null } },
  { logoUrl: { not: "" } },
  { coverBannerUrl: { not: null } },
  { coverBannerUrl: { not: "" } },
  { services: { some: {} } },
  { stylists: { some: {} } },
];
