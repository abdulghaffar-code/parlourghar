import { AppError } from "../../common/app-error";

export interface GeocodeResult {
  lat: number;
  lng: number;
  /** Full human-readable address. */
  label: string;
  /** Short area hint (neighbourhood/suburb + city) for compact display. */
  shortLabel: string;
}

export interface GeocodeSuggestion extends GeocodeResult {
  id: string;
}

// Mapbox's Geocoding API has essentially no coverage for Karachi's informal
// neighbourhood/bazaar names ("Lee Market", "Kharadar" — verified empty
// responses even with a Pakistan country filter). OpenStreetMap/Nominatim
// does, since it's built from local contributor data — switched the search
// backend here while the map tiles themselves stay on Mapbox GL.
const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";

// Nominatim's usage policy requires a descriptive User-Agent identifying the
// application (a generic browser UA gets blocked) and asks for at most ~1
// request/sec — doing this server-side (not per-browser) lets both be
// enforced centrally instead of trusting every client.
const USER_AGENT = "ParlourGhar/1.0 (+https://parlourghar.com)";

// Loose "left,top,right,bottom" box around Karachi — biases ranking (doesn't
// hard-restrict; bounded=0) towards the city this marketplace serves.
const KARACHI_VIEWBOX = "66.55,25.75,67.65,24.55";

let lastCallAt = 0;
let chain: Promise<unknown> = Promise.resolve();

/** Serializes every outgoing Nominatim call to ~1/sec app-wide, per their usage policy. */
function throttledFetch(url: string): Promise<Response> {
  const run = async (): Promise<Response> => {
    const wait = Math.max(0, lastCallAt + 1100 - Date.now());
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCallAt = Date.now();
    try {
      return await fetch(url, {
        headers: { "User-Agent": USER_AGENT, "Accept-Language": "en" },
        signal: AbortSignal.timeout(8000),
      });
    } catch (err: any) {
      if (err?.name === "TimeoutError" || err?.name === "AbortError") {
        throw new AppError(504, "The location service took too long to respond. Please try again.");
      }
      throw new AppError(502, "Couldn't reach the location service. Please try again.");
    }
  };
  const result = chain.then(run);
  // Keep the chain alive regardless of outcome so one failed/slow call
  // doesn't wedge the throttle for every request queued behind it.
  chain = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

interface NominatimAddress {
  neighbourhood?: string;
  suburb?: string;
  city_district?: string;
  town?: string;
  city?: string;
}

interface NominatimItem {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: NominatimAddress;
}

function shortLabelFrom(item: NominatimItem): string {
  const addr = item.address ?? {};
  const primary = addr.neighbourhood || addr.suburb || addr.city_district || addr.town;
  // Nominatim's Pakistan hierarchy reports the metro area as "Karachi
  // Division"/"Karachi District" — trim that down to the plain city name
  // clients actually recognize.
  const city = (addr.city || addr.town || "Karachi").replace(/\s+(Division|District)$/i, "");
  const parts = Array.from(new Set([primary, city].filter(Boolean)));
  return parts.length ? parts.join(", ") : item.display_name;
}

function toResult(item: NominatimItem): GeocodeResult {
  return {
    lat: Number(item.lat),
    lng: Number(item.lon),
    label: item.display_name,
    shortLabel: shortLabelFrom(item),
  };
}

// Nominatim's free public endpoint is shared, best-effort, and rate-limited
// to ~1 request/sec app-wide (see throttledFetch above) — a burst of use
// anywhere on the platform (someone else searching an address right as an
// owner clicks "Current Location") can queue a lookup long enough to time
// out or land during a transient Nominatim hiccup. Two things make that far
// less visible: a small in-memory cache (repeat/nearby lookups skip
// Nominatim — and the shared queue — entirely), and a single retry on
// failure below. Only ever cache a *success*, never a failure, so a retry
// (or a later independent call) always gets a fresh attempt rather than
// being stuck behind a stale null/empty result. Per-server-instance and not
// persisted — resets on redeploy, which is fine for what is fundamentally
// a short-lived speedup, not a source of truth.
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const CACHE_MAX_ENTRIES = 2000;

function makeCache<T>() {
  const store = new Map<string, { value: T; at: number }>();
  return {
    get(key: string): T | null {
      const hit = store.get(key);
      if (!hit) return null;
      if (Date.now() - hit.at > CACHE_TTL_MS) {
        store.delete(key);
        return null;
      }
      return hit.value;
    },
    set(key: string, value: T) {
      if (store.size >= CACHE_MAX_ENTRIES) {
        // Map preserves insertion order, so the first key is always the oldest.
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
      store.set(key, { value, at: Date.now() });
    },
  };
}

const searchCache = makeCache<GeocodeSuggestion[]>();
const reverseCache = makeCache<GeocodeResult>();

/** Forward-geocode free text into a short list of candidate matches, for an autocomplete dropdown. */
export async function search(query: string, limit = 6): Promise<GeocodeSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];

  const cacheKey = `${q.toLowerCase()}::${limit}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    q,
    format: "jsonv2",
    addressdetails: "1",
    limit: String(Math.min(Math.max(limit, 1), 10)),
    countrycodes: "pk",
    viewbox: KARACHI_VIEWBOX,
    bounded: "0",
  });

  const res = await throttledFetch(`${NOMINATIM_BASE}/search?${params.toString()}`);
  if (!res.ok) return [];
  const data = (await res.json().catch(() => null)) as NominatimItem[] | null;
  const results = (Array.isArray(data) ? data : []).map((item) => ({ id: String(item.place_id), ...toResult(item) }));
  if (results.length) searchCache.set(cacheKey, results);
  return results;
}

async function reverseOnce(url: string): Promise<NominatimItem | null> {
  try {
    // throttledFetch throws (rather than returning a rejected response) on
    // a timeout/network error — caught here so that failure is just another
    // "this attempt didn't work" the retry in reverse() below can act on,
    // the same as a non-ok HTTP status. Without this, the first attempt
    // throwing would skip the retry entirely (an exception bypasses `??`).
    const res = await throttledFetch(url);
    if (!res.ok) return null;
    const item = (await res.json().catch(() => null)) as (NominatimItem & { error?: string }) | null;
    if (!item || !item.display_name) return null;
    return item;
  } catch {
    return null;
  }
}

/** Reverse-geocode a coordinate pair into a readable address label. */
export async function reverse(lat: number, lng: number): Promise<GeocodeResult | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new AppError(400, "Invalid coordinates");
  }

  // Rounded to ~11m — close enough to reuse for "basically the same spot"
  // (reopening the picker, a nearby salon) without ever serving a stale
  // label for a pin that actually moved somewhere meaningfully different.
  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = reverseCache.get(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: "jsonv2",
    addressdetails: "1",
    zoom: "18",
  });
  const url = `${NOMINATIM_BASE}/reverse?${params.toString()}`;

  const item = (await reverseOnce(url)) ?? (await reverseOnce(url));
  if (!item) return null;

  const result = toResult(item);
  reverseCache.set(cacheKey, result);
  return result;
}
