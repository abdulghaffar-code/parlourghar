import { z } from "zod";

export const createReviewSchema = z.object({
  salonId: z.string().min(1, "Salon is required"),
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
