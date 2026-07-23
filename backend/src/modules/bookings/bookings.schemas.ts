import { z } from "zod";

export const createBookingSchema = z.object({
  salonId: z.string(),
  serviceIds: z.array(z.string()),
  stylistId: z.string().optional(),
  slotTime: z.string().refine((v) => !isNaN(Date.parse(v)), { message: "Invalid date string" }),
  notes: z.string().optional(),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const updateBookingStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "AWAITING_SLOT", "COMPLETED", "CANCELLED"]),
});
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
