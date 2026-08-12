/**
 * Geocoding helpers backed by Mapbox's Geocoding API v6 (the current,
 * non-deprecated version — v5 is on Mapbox's deprecation path). Used by every
 * location picker/search box in the app.
 *
 * reverseGeocode → turns raw GPS coordinates into a human-readable place label
 *                  (e.g. "Gulistan-e-Jauhar, Karachi") for location pickers.
 * forwardGeocode → turns a typed address/area into a single best-match
 *                  coordinate + label (used where only one result is needed,
 *                  e.g. the map page's inline "Go" search).
 * searchAddress  → turns a typed address/area into a short list of candidate
 *                  matches for an autocomplete-style dropdown, so the user
 *                  picks the right one instead of trusting a single guess.
 */
import { MAPBOX_TOKEN } from "./mapbox";

export interface GeocodeResult {
  lat: number;
  lng: number;
  /** Human-readable full address from the geocoder. */
  label: string;
  /** Short area hint (neighbourhood/city) when available. */
  shortLabel: string;
}

export interface GeocodeSuggestion extends GeocodeResult {
  id: string;
}

const GEOCODING_BASE = "https://api.mapbox.com/search/geocode/v6";

// Bias/limit results to Pakistan since this marketplace is Karachi-only —
// keeps irrelevant global matches out of the suggestion list.
const COUNTRY = "pk";

interface MapboxFeature {
  id?: string;
  geometry: { coordinates: [number, number] };
  properties: {
    full_address?: string;
    name?: string;
    place_formatted?: string;
    context?: { place?: { name?: string }; neighborhood?: { name?: string } };
  };
}

function shortLabelFrom(f: MapboxFeature): string {
  const ctx = f.properties.context;
  const neighborhood = ctx?.neighborhood?.name;
  const place = ctx?.place?.name;
  const parts = [neighborhood, place].filter(Boolean);
  if (parts.length) return parts.join(", ");
  return f.properties.place_formatted || f.properties.name || f.properties.full_address || "";
}

function toResult(f: MapboxFeature): GeocodeResult {
  const [lng, lat] = f.geometry.coordinates;
  return {
    lat,
    lng,
    label: f.properties.full_address || f.properties.name || "",
    shortLabel: shortLabelFrom(f),
  };
}

/** Reverse-geocode a coordinate pair into a readable address label. */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult | null> {
  if (!MAPBOX_TOKEN) return null;
  try {
    const url = `${GEOCODING_BASE}/reverse?longitude=${lng}&latitude=${lat}&access_token=${MAPBOX_TOKEN}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const feature: MapboxFeature | undefined = data?.features?.[0];
    if (!feature) return null;
    return toResult(feature);
  } catch {
    return null;
  }
}

/** Forward-geocode a free-text query into the single best-match coordinate + label. */
export async function forwardGeocode(query: string): Promise<GeocodeResult | null> {
  const results = await searchAddress(query);
  return results[0] ?? null;
}

/** Forward-geocode a free-text query into a short list of candidate matches. */
export async function searchAddress(
  query: string,
  opts?: { proximity?: [number, number]; limit?: number }
): Promise<GeocodeSuggestion[]> {
  const q = query.trim();
  if (q.length < 3 || !MAPBOX_TOKEN) return [];
  try {
    const params = new URLSearchParams({
      q,
      access_token: MAPBOX_TOKEN,
      country: COUNTRY,
      limit: String(opts?.limit ?? 5),
    });
    if (opts?.proximity) params.set("proximity", opts.proximity.join(","));
    const res = await fetch(`${GEOCODING_BASE}/forward?${params.toString()}`);
    if (!res.ok) return [];
    const data = await res.json();
    const features: MapboxFeature[] = Array.isArray(data?.features) ? data.features : [];
    return features.map((f, i) => ({ id: f.id ?? String(i), ...toResult(f) }));
  } catch {
    return [];
  }
}
