/**
 * Geocoding helpers backed by OpenStreetMap's Nominatim API (free, no key).
 *
 * reverseGeocode → turns raw GPS coordinates into a human-readable place label
 *                  (e.g. "Gulistan-e-Jauhar, Karachi") for location pickers.
 * forwardGeocode → turns a typed address/area into coordinates + a label for
 *                  the map's custom-location input.
 */

export interface GeocodeResult {
  lat: number;
  lng: number;
  /** Human-readable display name from the geocoder. */
  label: string;
  /** Short area hint (neighbourhood/town/city) when available. */
  shortLabel: string;
}

const NOMINATIM_HEADERS: Record<string, string> = {
  Accept: "application/json",
};

function pickShortLabel(displayName: string): string {
  const parts = displayName.split(",").map((p) => p.trim());
  // "…, Gulistan-e-Jauhar, Karachi, Sindh, Pakistan" → take the most local
  // meaningful part (skip numeric postal codes / country).
  const filtered = parts.filter((p) => !/^\d{4,6}$/.test(p) && p.toLowerCase() !== "pakistan");
  return filtered.slice(0, 2).join(", ") || displayName;
}

/** Reverse-geocode a coordinate pair into a readable address label. */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult | null> {
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`;
    const res = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.display_name) return null;
    return {
      lat,
      lng,
      label: data.display_name,
      shortLabel: pickShortLabel(data.display_name),
    };
  } catch {
    return null;
  }
}

/** Forward-geocode a free-text place query into coordinates + label. */
export async function forwardGeocode(query: string): Promise<GeocodeResult | null> {
  const q = query.trim();
  if (q.length < 3) return null;
  try {
    const url =
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=1&addressdetails=1`;
    const res = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    const hit = Array.isArray(data) ? data[0] : undefined;
    if (!hit?.lat || !hit?.lon) return null;
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    return {
      lat,
      lng,
      label: hit.display_name ?? q,
      shortLabel: pickShortLabel(hit.display_name ?? q),
    };
  } catch {
    return null;
  }
}
