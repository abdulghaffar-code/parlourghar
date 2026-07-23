import { z } from "zod";

// Query params come in as strings — coerce to numbers and bound-check.
export const nearbySalonsSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().positive().max(100).default(5),
});
export type NearbySalonsQuery = z.infer<typeof nearbySalonsSchema>;
