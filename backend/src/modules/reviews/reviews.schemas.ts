import { z } from "zod";

export const createReviewSchema = z.object({
  salonId: z.string().min(1, "Salon is required"),
  // The specific completed booking this review is for — reviews are scoped
  // per booking, not per salon, so a client can review a salon again after
  // a later visit even if they already reviewed an earlier one.
  bookingId: z.string().min(1, "A completed booking is required"),
  rating: z.number().int().min(1, "Please select a rating").max(5),
  comment: z
    .string()
    .min(10, "Please write at least 10 characters")
    .max(1000),
});
export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export const replySchema = z.object({
  merchantReply: z.string().min(1).max(1000),
});
export type ReplyInput = z.infer<typeof replySchema>;
