"use client";
import { useEffect, useRef, useState } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import { LocateFixed, MapPin, ChevronDown, Loader2, Crosshair, ArrowLeft, X, AlertTriangle } from "lucide-react";
import { KARACHI_AREAS } from "@/lib/mock-data";
import { reverseGeocode, searchAddress, type GeocodeSuggestion } from "@/lib/geocode";
import { MAPBOX_STYLE, DEFAULT_CENTER, isMapboxConfigured, loadMapboxGl } from "@/lib/mapbox";
import { getPositionWithFallback } from "@/lib/geolocation";
import { cn } from "@/lib/utils";

// Approximate Karachi area centres used for the quick "select an area" seed —
// the map + drag below is what actually determines the saved pin.
const AREA_COORDS: Record<string, [number, number]> = {
  Clifton: [24.8138, 67.0300],
  "DHA Phase 1-6": [24.7909, 67.0625],
  "Gulshan-e-Iqbal": [24.9215, 67.0972],
  "Bahria Town": [24.8592, 67.0822],
  PECHS: [24.8679, 67.0527],
  "KDA Scheme 1": [24.8607, 67.0104],
  "North Nazimabad": [24.9253, 67.0480],
  Nazimabad: [24.91, 67.038],
  Liaquatabad: [24.9, 67.06],
  "Orangi Town": [24.95, 66.99],
  Korangi: [24.82, 67.13],
  Defence: [24.7947, 67.062],
  Saddar: [24.856, 67.01],
  Malir: [24.874, 67.1924],
  Landhi: [24.85, 67.17],
};

export interface LocationValue {
  /** The human-readable label (area name, searched address, or GPS label). */
  label: string;
  /** Coordinates when known — the canonical saved location. */
  lat?: number;
  lng?: number;
}

interface LocationPickerProps {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
  placeholder?: string;
  /** Hide the embedded interactive map (e.g. compact forms). */
  showMap?: boolean;
}

/**
 * Production location picker for both parlour registration/edit and client
 * "preferred area" selection:
 *  - address search (backed by the /geocode proxy) with a result list to pick from
 *  - a "Use My Current Location" GPS button
 *  - an interactive Mapbox map with a pin fixed dead-center that the owner
 *    pans the map underneath (InDrive/Careem-style) to fine-tune the exact spot
 *  - a quick "select a known area" dropdown that just seeds the pin
 *
 * Every interaction — search, GPS, area-select, and panning the map — commits
 * immediately (onChange fires right away, matching this app's existing
 * autosave-style forms). Panning used to stage a "pending" position behind a
 * separate Confirm button, but that button was easy to miss (a small overlay
 * on the map) — silently leaving the old position saved even though the pin
 * visibly moved. Committing on every moveend removes that trap entirely.
 */
export function LocationPicker({ value, onChange, placeholder = "Select your area", showMap = true }: LocationPickerProps) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState(value.label ?? "");
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [dragging, setDragging] = useState(false);
  // "area" = the quick known-area dropdown; "custom" = free-text address
  // search in that same slot. Starts on "custom" only when there's already
  // a saved value that isn't one of the known areas (e.g. editing an
  // existing salon whose address was searched/dragged-in, not picked from
  // the list) — a brand-new, empty form always starts on the dropdown.
  const [mode, setMode] = useState<"area" | "custom">(
    value.label && !KARACHI_AREAS.includes(value.label) ? "custom" : "area"
  );
  const searchInputRef = useRef<HTMLInputElement>(null);

  // The pin's current position — seeded from `value`, then updated (and
  // immediately committed via onChange) by search/GPS/area-select/panning.
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    value.lat !== undefined && value.lng !== undefined ? { lat: value.lat, lng: value.lng } : null
  );
  const [pinLabel, setPinLabel] = useState(value.label ?? "");
  const [resolvingLabel, setResolvingLabel] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  // Set right before an explicit selection (search/area/GPS) flies the map —
  // those already know their exact label, so the moveend the flight itself
  // triggers shouldn't re-resolve (and re-stage) a redundant pending pin.
  const suppressNextMoveEndRef = useRef(false);

  // ── Initialize the map once ──────────────────────────────────────────────
  useEffect(() => {
    if (!showMap || !isMapboxConfigured || !mapContainerRef.current) return;
    if (mapRef.current) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    loadMapboxGl().then((mb) => {
      if (cancelled || !mapContainerRef.current) return;

      const startCenter: [number, number] = pin ? [pin.lng, pin.lat] : DEFAULT_CENTER;
      const map = new mb.Map({
        container: mapContainerRef.current,
        style: MAPBOX_STYLE,
        center: startCenter,
        zoom: pin ? 15 : 11,
        attributionControl: false,
      });
      map.addControl(new mb.NavigationControl({ showCompass: false }), "bottom-right");
      map.addControl(new mb.AttributionControl({ compact: true }));

      // InDrive-style: the pin stays fixed dead-center (rendered as a plain
      // overlay below, not a map marker) and the map pans underneath it —
      // there's only ever one pin, and it never drifts off-center.
      map.on("movestart", () => setDragging(true));
      map.on("moveend", () => {
        setDragging(false);
        if (suppressNextMoveEndRef.current) {
          suppressNextMoveEndRef.current = false;
          return;
        }
        const c = map.getCenter();
        handlePinMoved(c.lat, c.lng);
      });

      mapRef.current = map;

      // Cards this sits inside can still be reflowing width when the map
      // initializes (grid columns, async sidebar content) — re-measure once
      // after paint and on any subsequent resize so it never gets stuck at a
      // stale, too-small size.
      requestAnimationFrame(() => map.resize());
      if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
        resizeObserver = new ResizeObserver(() => map.resize());
        resizeObserver.observe(mapContainerRef.current);
      }
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      try {
        mapRef.current?.remove();
      } catch {
        // ignore teardown races
      }
      mapRef.current = null;
    };
    // Only ever re-run this on showMap toggling — position updates are
    // handled imperatively below so the map isn't torn down and rebuilt on
    // every keystroke or pan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMap]);

  // A map pan lands here: update the pin immediately and commit it — a
  // reverse-geocode call fills in a readable label a moment later, but the
  // coordinates themselves (what actually gets saved) are already final.
  function handlePinMoved(lat: number, lng: number) {
    setPin({ lat, lng });
    setError("");
    setResolvingLabel(true);
    const fallbackLabel = `Pin at ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    setPinLabel(fallbackLabel);
    onChange({ label: fallbackLabel, lat, lng });
    reverseGeocode(lat, lng).then((geo) => {
      setResolvingLabel(false);
      if (!geo?.shortLabel) return;
      setPinLabel(geo.shortLabel);
      setSearchText(geo.shortLabel);
      onChange({ label: geo.shortLabel, lat, lng });
    });
  }

  // Fly the map to a newly-committed position (search/area/GPS) — the pin
  // itself never moves on screen, only the map underneath it.
  function flyToPosition(lat: number, lng: number) {
    const map = mapRef.current;
    if (!map) return;
    suppressNextMoveEndRef.current = true;
    map.flyTo({ center: [lng, lat], zoom: 15, essential: true });
  }

  // ── Address search (debounced) ───────────────────────────────────────────
  useEffect(() => {
    const q = searchText.trim();
    if (q.length < 3) {
      setSuggestions([]);
      return;
    }
    setSearching(true);
    const handle = setTimeout(() => {
      searchAddress(q, { limit: 6 })
        .then((results) => setSuggestions(results))
        .finally(() => setSearching(false));
    }, 350);
    return () => clearTimeout(handle);
  }, [searchText]);

  // Dismiss the suggestions dropdown on outside click.
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function selectSuggestion(s: GeocodeSuggestion) {
    const label = s.shortLabel || s.label;
    setSearchText(label);
    setSuggestions([]);
    setShowSuggestions(false);
    setPin({ lat: s.lat, lng: s.lng });
    setPinLabel(label);
    flyToPosition(s.lat, s.lng);
    onChange({ label, lat: s.lat, lng: s.lng });
  }

  // Autofocus the search box the moment "Add a custom location" is chosen.
  useEffect(() => {
    if (mode === "custom") searchInputRef.current?.focus();
  }, [mode]);

  function handleSelectArea(area: string) {
    const coords = AREA_COORDS[area];
    if (!coords) return;
    const [lat, lng] = coords;
    setSearchText(area);
    setPin({ lat, lng });
    setPinLabel(area);
    flyToPosition(lat, lng);
    onChange({ label: area, lat, lng });
  }

  async function handleCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Location isn't supported on this browser.");
      return;
    }
    setLocating(true);
    setError("");
    try {
      const pos = await getPositionWithFallback();
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setPin({ lat, lng });
      flyToPosition(lat, lng);
      const geo = await reverseGeocode(lat, lng);
      const label = geo?.shortLabel ?? `Current Location (${lat.toFixed(3)}, ${lng.toFixed(3)})`;
      setPinLabel(label);
      setSearchText(label);
      onChange({ label, lat, lng });
      if (!geo) setError("Couldn't resolve an exact address. Using coordinates instead.");
    } catch (err: any) {
      if (err.code === err.PERMISSION_DENIED) {
        setError("Location access denied. Allow location access in your browser, or search/drag the map instead.");
      } else if (err.code === err.TIMEOUT) {
        setError("Location request timed out. Please try again.");
      } else {
        setError("Couldn't access your location. Please search or drag the map instead.");
      }
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="space-y-2.5">
      {/* One combined row: known-area dropdown (with "Add a custom location"
          as its first option) OR — once that's chosen — the free-text
          address search in the same slot, both sharing the GPS button. */}
      <div className="flex items-center gap-2">
        {mode === "area" ? (
          <div className="relative min-w-0 flex-1">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-magenta-500" />
            <select
              value={value.label && KARACHI_AREAS.includes(value.label) ? value.label : ""}
              onChange={(e) => {
                if (e.target.value === "__custom__") {
                  setMode("custom");
                  return;
                }
                if (e.target.value) handleSelectArea(e.target.value);
              }}
              className="w-full min-w-0 appearance-none rounded-xl border border-input bg-white py-2.5 pl-9 pr-9 text-sm outline-none focus:border-brand-purple-400 focus:ring-2 focus:ring-brand-purple-100"
            >
              <option value="">{placeholder}</option>
              <option value="__custom__">Add a custom location</option>
              {KARACHI_AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          </div>
        ) : (
          <div ref={searchBoxRef} className="relative min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMode("area")}
              aria-label="Choose from the area list instead"
              title="Choose from the area list instead"
              className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-brand-purple-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <input
              ref={searchInputRef}
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (suggestions[0]) selectSuggestion(suggestions[0]);
                } else if (e.key === "Escape") {
                  setShowSuggestions(false);
                }
              }}
              placeholder="Search an address — e.g. Lee Market, Kharadar…"
              className="w-full min-w-0 rounded-xl border border-input bg-white py-2.5 pl-9 pr-9 text-sm outline-none focus:border-brand-purple-400 focus:ring-2 focus:ring-brand-purple-100"
            />
            {searching ? (
              <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gray-400" />
            ) : searchText ? (
              <button
                type="button"
                onClick={() => {
                  setSearchText("");
                  setSuggestions([]);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectSuggestion(s)}
                    className="flex w-full items-start gap-2 px-3.5 py-2.5 text-left text-sm hover:bg-brand-purple-50"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-magenta-500" />
                    <span className="min-w-0 truncate">{s.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={handleCurrentLocation}
          disabled={locating}
          aria-label="Use my current location"
          title="Use my current location"
          className={cn(
            "flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-brand-purple-200 text-brand-purple-600 transition hover:bg-brand-purple-50 disabled:opacity-60",
            locating && "animate-pulse"
          )}
        >
          {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
        </button>
      </div>

      {error && (
        <p className="flex items-start gap-1.5 text-xs text-red-500">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
          {error}
        </p>
      )}

      {showMap && (
        <div>
          {!isMapboxConfigured ? (
            <div className="flex h-[220px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 text-center">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <p className="text-xs font-medium text-gray-600">Map unavailable right now.</p>
              <p className="text-[11px] text-gray-400">You can still search an address or select an area above.</p>
            </div>
          ) : (
            // isolate: the map's WebGL canvas can otherwise paint above other
            // UI (e.g. the notification dropdown) despite a lower z-index —
            // this pins its stacking context so nothing inside it can ever
            // escape above content outside this box.
            <div className="relative isolate overflow-hidden rounded-xl border border-gray-200">
              <div ref={mapContainerRef} className="h-[220px] w-full sm:h-[280px]" />

              {/* Fixed center pin — the map pans underneath it, InDrive-style,
                  instead of a draggable marker, so there's only ever one pin
                  and it's always dead-center. */}
              <div
                className={cn(
                  "pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 transition-transform duration-150 ease-out",
                  dragging ? "-translate-y-[calc(100%+8px)] scale-105" : "-translate-y-full"
                )}
              >
                <MapPin className="h-8 w-8 fill-brand-magenta-500 text-white drop-shadow-md" strokeWidth={1.5} />
              </div>
              {/* Ground shadow — sells the "lifted while panning" effect */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-1.5 w-3 -translate-x-1/2 translate-y-0.5 rounded-full bg-black/25 blur-[1.5px]" />

              {!pin && (
                <div className="pointer-events-none absolute inset-x-2 top-2 rounded-lg bg-white/95 px-2.5 py-1.5 text-center text-[11px] text-gray-500 shadow">
                  Search, use your location, or drag the map to place your pin
                </div>
              )}

              {pin && (
                <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center gap-2 rounded-lg bg-white/95 px-3 py-2 shadow">
                  <Crosshair className="h-3 w-3 shrink-0 text-brand-magenta-500" />
                  <p className="min-w-0 truncate text-xs font-medium text-gray-700">
                    {resolvingLabel ? "Resolving address…" : pinLabel || "Pin dropped"}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
