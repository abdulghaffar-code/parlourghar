import { z } from "zod";

export const createBookingSchema = z.object({
  salonId: z.string(),
  serviceIds: z.array(z.string()),
  stylistId: z.string().optional(),
  slotTime: z.string().refine((v) => !isNaN(Date.parse(v)), { message: "Invalid date string" }),
  notes: z.string().optional(),
  // A one-off service the salon's menu didn't list, added from the booking
  // wizard's "Add custom service" option.
  customServiceName: z.string().trim().min(1).optional(),
  customServicePrice: z.number().nonnegative().optional(),
  // Set by the booking wizard when one submission covers multiple people —
  // the same client-generated id on every person's create call ties their
  // separate Booking rows together for the "one container per party" view.
  groupId: z.string().optional(),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const updateBookingStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "AWAITING_SLOT", "COMPLETED", "CANCELLED"]),
});
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
