import { z } from "zod";

// Route requests always come from a client's live/selected point to one
// specific salon — never a bulk/batch shape, so this stays a single pair.
export const routeSchema = z.object({
  originLat: z.coerce.number().min(-90).max(90),
  originLng: z.coerce.number().min(-180).max(180),
  destLat: z.coerce.number().min(-90).max(90),
  destLng: z.coerce.number().min(-180).max(180),
});
export type RouteInput = z.infer<typeof routeSchema>;
