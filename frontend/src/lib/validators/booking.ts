import { z } from "zod";

export const bookingSchema = z.object({
  salonId: z.string().min(1),
  serviceIds: z.array(z.string()).min(1, "Select at least one service"),
  stylistId: z.string().optional(),
  slotTime: z.string().min(1, "Please select a time slot"),
  notes: z.string().max(500).optional(),
});

export const reviewSchema = z.object({
  serviceId: z.string().optional(),
  rating: z.number().min(1, "Rating required").max(5),
  comment: z
    .string()
    .min(10, "Please write at least 10 characters")
    .max(1000),
});

export type BookingFormValues = z.infer<typeof bookingSchema>;
export type ReviewFormValues = z.infer<typeof reviewSchema>;
