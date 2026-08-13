/**
 * Geocoding helpers — proxied through the backend's /geocode/* routes (see
 * backend/src/modules/geocode), which are backed by OpenStreetMap/Nominatim.
 *
 * Mapbox's own Geocoding API has essentially no data for Karachi's informal
 * neighbourhood/bazaar names ("Lee Market", "Kharadar" both came back
 * empty even with a Pakistan country filter) — Nominatim, built from local
 * OSM contributor data, resolves them correctly. The map tiles themselves
 * stay on Mapbox GL; only address search/reverse-lookup moved.
 *
 * reverseGeocode → turns raw GPS coordinates into a human-readable place label.
 * forwardGeocode → turns a typed address/area into a single best-match result.
 * searchAddress  → turns a typed address/area into a short list of candidate
 *                  matches for an autocomplete-style dropdown.
 */
import { api } from "./api-client";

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

/** Reverse-geocode a coordinate pair into a readable address label. */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult | null> {
  try {
    const { data } = await api.get<GeocodeResult | null>("/geocode/reverse", { params: { lat, lng } });
    return data ?? null;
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
export async function searchAddress(query: string, opts?: { limit?: number }): Promise<GeocodeSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  try {
    const { data } = await api.get<GeocodeSuggestion[]>("/geocode/search", {
      params: { q, limit: opts?.limit ?? 6 },
    });
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
