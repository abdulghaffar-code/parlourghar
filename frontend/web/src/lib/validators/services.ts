import { z } from "zod";

export const serviceSchema = z.object({
  name: z.string().min(2, "Service name required"),
  description: z.string().optional(),
  category: z.string().min(1, "Please select a category"),
  durationMins: z.number().min(15, "Minimum 15 minutes").max(480, "Maximum 8 hours"),
  price: z.number().min(100, "Minimum price PKR 100"),
  promoPercent: z.number().min(0).max(90).optional(),
});

export const quickPriceSchema = z.object({
  serviceId: z.string().min(1, "Select a service"),
  price: z.number().min(100, "Minimum price PKR 100"),
});

export const staffSchema = z.object({
  name: z.string().min(2, "Name required"),
  title: z.string().min(2, "Title required"),
  avatarUrl: z.string().optional(),
});

export type ServiceForm = z.infer<typeof serviceSchema>;
export type QuickPriceForm = z.infer<typeof quickPriceSchema>;
export type StaffForm = z.infer<typeof staffSchema>;
