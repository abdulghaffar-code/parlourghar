"use client";
import { useEffect, useRef, useState } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import { LocateFixed, MapPin, ChevronDown, Loader2, Crosshair, Search, X, Check, AlertTriangle } from "lucide-react";
import { KARACHI_AREAS } from "@/lib/mock-data";
import { reverseGeocode, searchAddress, type GeocodeSuggestion } from "@/lib/geocode";
import { MAPBOX_STYLE, DEFAULT_CENTER, isMapboxConfigured, loadMapboxGl } from "@/lib/mapbox";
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
 *  - address search (Mapbox Geocoding) with a result list to pick from
 *  - a "Use My Current Location" GPS button
 *  - an interactive Mapbox map with a draggable marker the owner can
 *    manually fine-tune to the exact building
 *  - a quick "select a known area" dropdown that just seeds the pin
 *
 * Search/GPS/area-select all commit immediately (onChange fires right away,
 * matching this app's existing autosave-style forms). A manual drag is the
 * one interaction that stages a pending position — the user hits
 * "Confirm Location" to save it, so an accidental nudge never silently
 * overwrites a saved pin.
 */
export function LocationPicker({ value, onChange, placeholder = "Select your area", showMap = true }: LocationPickerProps) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState("");
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // The marker's current position — seeded from `value`, then updated by
  // search/GPS/drag/area-select/map-click. May be "ahead of" the committed
  // `value` coords right after a manual drag, until Confirm is clicked.
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    value.lat !== undefined && value.lng !== undefined ? { lat: value.lat, lng: value.lng } : null
  );
  const [pinLabel, setPinLabel] = useState(value.label ?? "");
  const [resolvingLabel, setResolvingLabel] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const pendingConfirm =
    pin !== null && (pin.lat !== value.lat || pin.lng !== value.lng);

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

      // Click anywhere on the map to drop/move the pin — same convention as
      // the client nearby-search map's click-to-set-location.
      map.on("click", (e: any) => placeMarker(map, mb, e.lngLat.lat, e.lngLat.lng, true));

      if (pin) placeMarker(map, mb, pin.lat, pin.lng, false);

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

    function placeMarker(map: any, mb: any, lat: number, lng: number, fromDrag: boolean) {
      if (markerRef.current) {
        markerRef.current.setLngLat([lng, lat]);
      } else {
        const marker = new mb.Marker({ draggable: true, color: "#B8536B" })
          .setLngLat([lng, lat])
          .addTo(map);
        marker.on("dragend", () => {
          const pos = marker.getLngLat();
          handlePinMoved(pos.lat, pos.lng);
        });
        markerRef.current = marker;
      }
      if (fromDrag) handlePinMoved(lat, lng);
    }

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      try {
        mapRef.current?.remove();
      } catch {
        // ignore teardown races
      }
      mapRef.current = null;
      markerRef.current = null;
    };
    // Only ever re-run this on showMap toggling — position updates are
    // handled imperatively below so the map/marker aren't torn down and
    // rebuilt on every keystroke or drag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMap]);

  // A click on the map or a marker dragend lands here: stage the new
  // position and kick off a reverse-geocode preview, but don't commit yet.
  function handlePinMoved(lat: number, lng: number) {
    setPin({ lat, lng });
    setError("");
    setResolvingLabel(true);
    reverseGeocode(lat, lng).then((geo) => {
      setResolvingLabel(false);
      setPinLabel(geo?.shortLabel || `Pin at ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    });
  }

  // Fly the map to a newly-committed position and (re)place the marker.
  function flyAndMark(lat: number, lng: number) {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({ center: [lng, lat], zoom: 15, essential: true });
    loadMapboxGl().then((mb) => {
      if (markerRef.current) {
        markerRef.current.setLngLat([lng, lat]);
      } else {
        const marker = new mb.Marker({ draggable: true, color: "#B8536B" }).setLngLat([lng, lat]).addTo(map);
        marker.on("dragend", () => {
          const pos = marker.getLngLat();
          handlePinMoved(pos.lat, pos.lng);
        });
        markerRef.current = marker;
      }
    });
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
      searchAddress(q, pin ? { proximity: [pin.lng, pin.lat] } : undefined)
        .then((results) => setSuggestions(results))
        .finally(() => setSearching(false));
    }, 350);
    return () => clearTimeout(handle);
  }, [searchText, pin]);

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
    setSearchText("");
    setSuggestions([]);
    setShowSuggestions(false);
    setPin({ lat: s.lat, lng: s.lng });
    setPinLabel(s.shortLabel || s.label);
    flyAndMark(s.lat, s.lng);
    onChange({ label: s.shortLabel || s.label, lat: s.lat, lng: s.lng });
  }

  function handleSelectArea(area: string) {
    const coords = AREA_COORDS[area];
    if (!coords) return;
    const [lat, lng] = coords;
    setPin({ lat, lng });
    setPinLabel(area);
    flyAndMark(lat, lng);
    onChange({ label: area, lat, lng });
  }

  function handleCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Location isn't supported on this browser.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLocating(false);
        setPin({ lat, lng });
        flyAndMark(lat, lng);
        const geo = await reverseGeocode(lat, lng);
        const label = geo?.shortLabel ?? `Current Location (${lat.toFixed(3)}, ${lng.toFixed(3)})`;
        setPinLabel(label);
        onChange({ label, lat, lng });
        if (!geo) setError("Couldn't resolve an exact address. Using coordinates instead.");
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setError("Location access denied. Allow location access in your browser, or search/drag the pin instead.");
        } else if (err.code === err.TIMEOUT) {
          setError("Location request timed out. Please try again.");
        } else {
          setError("Couldn't access your location. Please search or drag the pin instead.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function confirmPin() {
    if (!pin) return;
    onChange({ label: pinLabel || `Pin at ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`, lat: pin.lat, lng: pin.lng });
  }

  return (
    <div className="space-y-2.5">
      {/* Quick area seed (optional convenience — the map below is canonical) */}
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-magenta-500" />
        <select
          value={value.label && KARACHI_AREAS.includes(value.label) ? value.label : ""}
          onChange={(e) => e.target.value && handleSelectArea(e.target.value)}
          className="w-full appearance-none rounded-xl border border-input bg-white py-2.5 pl-9 pr-9 text-sm outline-none focus:border-brand-purple-400 focus:ring-2 focus:ring-brand-purple-100"
        >
          <option value="">{placeholder}</option>
          {KARACHI_AREAS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
      </div>

      {/* Address search + GPS */}
      <div className="flex items-center gap-2">
        <div ref={searchBoxRef} className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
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
            placeholder="Search an address…"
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
            <div className="relative overflow-hidden rounded-xl border border-gray-200">
              <div ref={mapContainerRef} className="h-[220px] w-full sm:h-[280px]" />
              {!pin && (
                <div className="pointer-events-none absolute inset-x-2 bottom-2 rounded-lg bg-white/95 px-2.5 py-1.5 text-center text-[11px] text-gray-500 shadow">
                  Search, use your location, or tap the map to drop a pin
                </div>
              )}
            </div>
          )}

          {/* Coordinates + confirm bar */}
          {pin && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50/80 px-3 py-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-xs font-medium text-gray-700">
                  <Crosshair className="h-3 w-3 shrink-0 text-brand-magenta-500" />
                  {resolvingLabel ? "Resolving address…" : pinLabel || "Pin dropped"}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-gray-400">
                  {pin.lat.toFixed(6)}, {pin.lng.toFixed(6)}
                </p>
              </div>
              {pendingConfirm && (
                <button
                  type="button"
                  onClick={confirmPin}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-purple-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-purple-800"
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirm Location
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
