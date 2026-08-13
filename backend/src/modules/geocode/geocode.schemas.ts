import { z } from "zod";

export const searchQuerySchema = z.object({
  q: z.string().min(1),
  limit: z.coerce.number().int().min(1).max(10).optional(),
});

export const reverseQuerySchema = z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
});
