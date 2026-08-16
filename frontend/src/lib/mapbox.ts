/**
 * Shared Mapbox GL configuration. Kept tiny and centralized so every map
 * component reads the token/style/default-center from one place instead of
 * duplicating magic values.
 */

export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";

/** True once a token is actually configured — components use this to show a
 *  clear "map unavailable" state instead of a silent blank tile grid. */
export const isMapboxConfigured = MAPBOX_TOKEN.length > 0;

export const MAPBOX_STYLE = "mapbox://styles/mapbox/streets-v12";
/** Satellite imagery + labels — the "Layers" toggle on the map page swaps to this. */
export const MAPBOX_STYLE_SATELLITE = "mapbox://styles/mapbox/satellite-streets-v12";

// Karachi center, matches the same fallback used across the app's Leaflet-era
// components (LocationPicker, MapView) so behavior doesn't shift.
export const DEFAULT_CENTER: [number, number] = [67.0104, 24.8607]; // [lng, lat] — Mapbox order

/**
 * Dynamically loads the mapbox-gl JS module (never imported statically, to
 * keep it out of the SSR bundle and avoid touching `window` during server
 * render). Handles both possible interop shapes a bundler can hand back for
 * this package's UMD build — `{ default: mapboxgl }` or the namespace object
 * itself already being `mapboxgl` — so a bundler/version change can't
 * silently turn every map on the site into a runtime crash.
 */
export async function loadMapboxGl() {
  const mod: any = await import("mapbox-gl");
  const mapboxgl = mod.default ?? mod;
  mapboxgl.accessToken = MAPBOX_TOKEN;
  return mapboxgl;
}

/**
 * Builds a GeoJSON polygon approximating a circle of `radiusKm` around
 * `center` ([lng, lat]) — used to draw the search-radius ring on the map.
 * Hand-rolled instead of pulling in @turf/turf just for this one shape.
 */
export function circlePolygon(center: [number, number], radiusKm: number, points = 64) {
  const [lng, lat] = center;
  const coords: [number, number][] = [];
  const earthRadiusKm = 6371;
  const latRad = (lat * Math.PI) / 180;
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * 2 * Math.PI;
    const dLat = (radiusKm / earthRadiusKm) * Math.cos(angle);
    const dLng = ((radiusKm / earthRadiusKm) * Math.sin(angle)) / Math.cos(latRad);
    coords.push([lng + (dLng * 180) / Math.PI, lat + (dLat * 180) / Math.PI]);
  }
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "Polygon" as const, coordinates: [coords] },
  };
}
