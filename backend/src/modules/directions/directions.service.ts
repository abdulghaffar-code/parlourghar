import { AppError, BadRequestError } from "../../common/app-error";
import type { RouteInput } from "./directions.schemas";

export interface RouteResult {
  distanceKm: number;
  durationMin: number;
  /** GeoJSON LineString coordinates ([lng, lat] pairs) for drawing the road route. */
  geometry: { type: "LineString"; coordinates: [number, number][] };
}

const DIRECTIONS_BASE = "https://api.mapbox.com/directions/v5/mapbox/driving";

/**
 * Road-based route between one client point and one salon, via Mapbox
 * Directions. Kept server-side (not called from the browser per-marker) so
 * the token stays centralized and callers can't be tempted into requesting
 * routes for every result in a list — only ever for the single selected
 * candidate, per the "don't call routing for thousands of parlours" rule.
 */
export async function getRoute(input: RouteInput): Promise<RouteResult> {
  const token = process.env.MAP_BOX_TOKEN;
  if (!token) {
    throw new AppError(503, "Routing is temporarily unavailable (Mapbox token not configured).");
  }

  const coords = `${input.originLng},${input.originLat};${input.destLng},${input.destLat}`;
  const url = `${DIRECTIONS_BASE}/${coords}?geometries=geojson&overview=full&access_token=${token}`;

  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new AppError(502, "Couldn't reach the routing service. Please try again.");
  }

  if (res.status === 401 || res.status === 403) {
    throw new AppError(503, "Routing is temporarily unavailable (Mapbox token invalid).");
  }
  if (res.status === 429) {
    throw new AppError(429, "Too many route requests right now. Please try again shortly.");
  }
  if (!res.ok) {
    throw new AppError(502, "The routing service returned an error.");
  }

  const data = (await res.json()) as {
    routes?: Array<{ distance: number; duration: number; geometry: RouteResult["geometry"] }>;
  };
  const route = data?.routes?.[0];
  if (!route) {
    throw new BadRequestError("No drivable route was found between these two points.");
  }

  return {
    distanceKm: Math.round((route.distance / 1000) * 10) / 10,
    durationMin: Math.round(route.duration / 60),
    geometry: route.geometry,
  };
}
