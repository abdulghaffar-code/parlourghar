import { z } from "zod";

export const createBookingSchema = z.object({
  salonId: z.string(),
  serviceIds: z.array(z.string()),
  stylistId: z.string().optional(),
  slotTime: z.string().refine((v) => !isNaN(Date.parse(v)), { message: "Invalid date string" }),
  notes: z.string().optional(),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
