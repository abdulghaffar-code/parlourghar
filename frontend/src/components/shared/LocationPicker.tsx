"use client";
import { useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin, ChevronDown, Loader2, Crosshair } from "lucide-react";
import { KARACHI_AREAS } from "@/lib/mock-data";
import { reverseGeocode, forwardGeocode } from "@/lib/geocode";
import { cn } from "@/lib/utils";

// Approximate Karachi area centres used to position the mini-map preview when a
// predefined area is chosen (leaflet needs coords to render a pin).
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
  /** The human-readable label (area name, custom address, or GPS label). */
  label: string;
  /** Coordinates when known (used for the mini-map preview). */
  lat?: number;
  lng?: number;
}

interface LocationPickerProps {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
  placeholder?: string;
  /** Hide the embedded map preview (e.g. compact forms). */
  showMap?: boolean;
}

const KARACHI_CENTER: [number, number] = [24.8607, 67.0104];

/**
 * Client signup location selection:
 *  - dropdown of pre-defined Karachi areas + “Add Custom Location”
 *  - a GPS “current location” button (reverse-geocoded to a readable address)
 *  - a live mini-map preview showing the pinned selection
 */
export function LocationPicker({ value, onChange, placeholder = "Select your area", showMap = true }: LocationPickerProps) {
  const [mode, setMode] = useState<"select" | "custom">("select");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [customText, setCustomText] = useState("");
  const [customCoords, setCustomCoords] = useState<[number, number] | null>(null);
  const [geocoding, setGeocoding] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  const selectedCoords: [number, number] | null =
    value.lat !== undefined && value.lng !== undefined
      ? [value.lat, value.lng]
      : (value.label && AREA_COORDS[value.label]) || null;

  // Render the mini-map preview + pin whenever the selection changes.
  useEffect(() => {
    if (!showMap) return;
    if (!mapContainerRef.current) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    import("leaflet").then((L) => {
      if (cancelled || !mapContainerRef.current) return;
      if ((mapContainerRef.current as any)._leaflet_id) return;

      // Fix default icon paths
      // @ts-ignore
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(mapContainerRef.current, {
        center: selectedCoords ?? KARACHI_CENTER,
        zoom: selectedCoords ? 13 : 11,
        zoomControl: false,
        scrollWheelZoom: false,
        dragging: false,
        touchZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;

      // Leaflet sizes its tile grid off the container's dimensions at the
      // exact moment L.map() runs. On a settings/form page this card's
      // width can still be settling (grid columns, sidebar content loading
      // in async, fonts reflowing) — if that happens after init, the map
      // only ever fills its stale, smaller size and the rest stays blank
      // white. Re-measure once after paint, and keep re-measuring whenever
      // the container's actual size changes afterwards.
      requestAnimationFrame(() => map.invalidateSize());
      if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
        resizeObserver = new ResizeObserver(() => map.invalidateSize());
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
      markerRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showMap]);

  // Keep the pin + view in sync with the current selection.
  useEffect(() => {
    if (!showMap || !mapRef.current) return;

    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !mapRef.current) return;
      const map = mapRef.current;

      if (markerRef.current) {
        try {
          markerRef.current.remove();
        } catch {
          // already removed
        }
        markerRef.current = null;
      }

      if (selectedCoords) {
        markerRef.current = L.marker(selectedCoords).addTo(map);
        map.setView(selectedCoords, 13, { animate: true });
      } else {
        map.setView(KARACHI_CENTER, 11, { animate: true });
      }
    });

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCoords?.[0], selectedCoords?.[1], showMap]);

  function handleSelectArea(area: string) {
    if (area === "__custom__") {
      setMode("custom");
      setError("");
      return;
    }
    setMode("select");
    const coords = AREA_COORDS[area];
    onChange({ label: area, lat: coords?.[0], lng: coords?.[1] });
  }

  async function handleCurrentLocation() {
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
        const geo = await reverseGeocode(lat, lng);
        onChange({ label: geo?.shortLabel ?? `Current Location (${lat.toFixed(3)}, ${lng.toFixed(3)})`, lat, lng });
        setMode("select");
        setLocating(false);
        setError(geo ? "" : "Couldn't resolve an exact address — using coordinates.");
      },
      () => {
        setLocating(false);
        setError("Couldn't access your location. Please allow access.");
      }
    );
  }

  async function handleAddCustom() {
    const text = customText.trim();
    if (text.length < 3) {
      setError("Please type a location or address.");
      return;
    }
    setGeocoding(true);
    setError("");
    try {
      const geo = await forwardGeocode(text);
      if (geo) {
        onChange({ label: geo.shortLabel || text, lat: geo.lat, lng: geo.lng });
        setCustomCoords([geo.lat, geo.lng]);
        setCustomText(geo.shortLabel || text);
        setMode("select");
      } else {
        // Keep the typed label even without coordinates — still usable.
        onChange({ label: text });
        setMode("select");
        setError("Couldn't pinpoint it on the map, but saved your address.");
      }
    } finally {
      setGeocoding(false);
    }
  }

  return (
    <div className="space-y-2.5">
      {mode === "custom" ? (
        <div>
          <div className="flex items-center gap-2">
            <input
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddCustom();
                }
              }}
              placeholder="Type your area or street address…"
              autoFocus
              className="min-w-0 flex-1 rounded-xl border border-input bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-purple-400 focus:ring-2 focus:ring-brand-purple-100"
            />
            <button
              type="button"
              onClick={handleAddCustom}
              disabled={geocoding}
              className="shrink-0 rounded-xl bg-brand-purple-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-purple-800 disabled:opacity-60"
            >
              {geocoding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Add"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("select");
                setError("");
              }}
              className="shrink-0 rounded-xl border px-3 py-2.5 text-xs font-semibold text-gray-500 hover:bg-gray-50"
            >
              List
            </button>
          </div>
          <p className="mt-1 text-[11px] text-gray-400">
            Tip: GPS-style “Current Location (24.86, 67.01)” is auto-converted to a readable address.
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-magenta-500" />
            <select
              value={value.label && (KARACHI_AREAS.includes(value.label) ? value.label : "")}
              onChange={(e) => handleSelectArea(e.target.value)}
              className="w-full appearance-none rounded-xl border border-input bg-white py-2.5 pl-9 pr-9 text-sm outline-none focus:border-brand-purple-400 focus:ring-2 focus:ring-brand-purple-100"
            >
              <option value="">
                {value.label && !KARACHI_AREAS.includes(value.label) ? value.label : placeholder}
              </option>
              <option value="__custom__">✏️ Add custom location…</option>
              {KARACHI_AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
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
      )}

      {error && <p className="text-xs text-red-500">{error}</p>}

      {showMap && (
        <div className="relative overflow-hidden rounded-xl border border-gray-200">
          <div ref={mapContainerRef} className="h-[200px] w-full" />
          {selectedCoords ? (
            <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-gray-700 shadow">
              <Crosshair className="h-3 w-3 shrink-0 text-brand-magenta-500" />
              <span className="truncate">{value.label || "Selected location"}</span>
            </div>
          ) : (
            <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] text-gray-500 shadow">
              Select a location to preview it on the map
            </div>
          )}
        </div>
      )}
    </div>
  );
}
