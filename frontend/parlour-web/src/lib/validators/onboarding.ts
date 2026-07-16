import { z } from "zod";

export const basicInfoSchema = z.object({
  name: z.string().min(3, "Salon name must be at least 3 characters"),
  area: z.string().min(1, "Please select an area"),
  ownerName: z.string().min(3, "Owner name required (must match CNIC)"),
  address: z.string().min(10, "Please provide a complete street address"),
  whatsapp: z.string().regex(/^\+92[0-9]{10}$/, "Format: +923XXXXXXXXX"),
  contactEmail: z.string().email("Valid email required"),
});

export const verificationSchema = z.object({
  cnicNumber: z
    .string()
    .regex(/^\d{5}-\d{7}-\d{1}$/, "CNIC format: 42101-1234567-1"),
  cnicFrontUrl: z.string().min(1, "CNIC front image required"),
  cnicBackUrl: z.string().min(1, "CNIC back image required"),
  ntnCertUrl: z.string().optional(),
});

export const portfolioSchema = z.object({
  coverBannerUrl: z.string().optional(),
  logoUrl: z.string().optional(),
  videoTourUrl: z
    .string()
    .optional()
    .refine(
      (v) => !v || v.includes("youtube.com") || v.includes("youtu.be") || v.includes("vimeo.com"),
      "Must be a YouTube or Vimeo link"
    ),
  portfolioImages: z
    .array(z.object({ imageUrl: z.string(), category: z.string().default("") }))
    .max(6, "Maximum 6 portfolio images allowed"),
});

export const workingHoursSchema = z.object({
  workingHours: z.array(
    z.object({
      dayOfWeek: z.number().min(0).max(6),
      openTime: z.string(),
      closeTime: z.string(),
      isOffDay: z.boolean(),
    })
  ),
  amenities: z.array(z.string()),
  hasBackupGenerator: z.boolean(),
  generatorType: z.string().optional(),
});

export type BasicInfoForm = z.infer<typeof basicInfoSchema>;
export type VerificationForm = z.infer<typeof verificationSchema>;
export type PortfolioForm = z.infer<typeof portfolioSchema>;
export type WorkingHoursForm = z.infer<typeof workingHoursSchema>;
