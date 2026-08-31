import { z } from "zod";

/**
 * The entire parlour registration form — business info, account creation,
 * portfolio/brand assets, and working hours — all live on one page (see
 * app/parlour/onboarding/basic-info/page.tsx), so this is one schema
 * instead of the three separate per-step ones this used to be. The backend
 * still saves it in the same three steps (onboardingApi.saveStep1/2/3) —
 * useSubmitOnboarding() in hooks/useOnboardingWizard.ts just fires all
 * three in sequence from this one form.
 */
export const onboardingSchema = z.object({
  // Business Identity
  name: z.string().min(3, "Salon name must be at least 3 characters"),
  ownerName: z.string().min(3, "Owner name is required"),
  // Physical Location
  area: z.string().min(1, "Please select an area"),
  address: z.string().min(10, "Please provide a complete street address"),
  // Coordinates from the location map picker — not a visible form field, so
  // optional/no message; a typed custom address that failed geocoding has none.
  lat: z.number().optional(),
  lng: z.number().optional(),
  // Contact Details
  whatsapp: z.string().regex(/^\+92[0-9]{10}$/, "Format: +923XXXXXXXXX"),
  contactEmail: z.string().email("Valid email required"),
  // Brand Assets & Portfolio
  coverBannerUrl: z.string().optional(),
  logoUrl: z.string().optional(),
  about: z.string().max(600, "Keep it under 600 characters").optional(),
  portfolioImages: z
    .array(z.object({ imageUrl: z.string(), category: z.string() }))
    .max(3, "Maximum 3 portfolio images allowed"),
  // Working Hours — one time range applied to every day that's checked "open"
  // (see WORKING_DAYS / openTime / closeTime below); a day left unchecked is
  // saved as that day's isOffDay: true.
  openTime: z.string(),
  closeTime: z.string(),
  workingDays: z.array(z.number().min(0).max(6)).min(1, "Pick at least one working day"),
  // Customer Experience
  amenities: z.array(z.string()),
  hasBackupGenerator: z.boolean(),
  generatorType: z.string().optional(),
});

export type OnboardingForm = z.infer<typeof onboardingSchema>;
