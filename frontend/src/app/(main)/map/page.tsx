"use client";

import { Suspense, useState, useMemo, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import dynamic from "next/dynamic";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  MapPin, SlidersHorizontal, Star, Clock, Navigation,
  ChevronDown, Info, Layers, Crosshair, ExternalLink, Search, Loader2,
  Menu, X, Route, AlertTriangle,
} from "lucide-react";
import { KARACHI_AREAS } from "@/lib/mock-data";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { salonsApi, directionsApi } from "@/lib/api-client";
import { useSalonServices, useSalonStaff } from "@/hooks/useSalons";
import { reverseGeocode, forwardGeocode, searchAddress, type GeocodeSuggestion } from "@/lib/geocode";
import type { Salon, Service } from "@/types";
import type { MapStyleMode } from "@/components/map/MapView";
import { cn, getInitials } from "@/lib/utils";

interface RouteResult { distanceKm: number; durationMin: number }

// A salon plus the computed distance + live accepting-bookings flag from /salons/nearby
type NearbySalon = Salon & { _distKm?: number; isAcceptingBookings?: boolean };

// A salon is shown OPEN only if it's open AND still accepting bookings (live via socket)
function isSalonOpen(s: { isOpenNow?: boolean; isAcceptingBookings?: boolean }) {
  return Boolean(s.isOpenNow) && s.isAcceptingBookings !== false;
}

// Area → lat/lng lookup
const AREA_COORDS: Record<string, [number, number]> = {
  "Clifton":          [24.8138, 67.0300],
  "DHA Phase 1-6":   [24.7909, 67.0625],
  "Gulshan-e-Iqbal": [24.9215, 67.0972],
  "Bahria Town":     [24.8592, 67.0822],
  "PECHS":           [24.8679, 67.0527],
  "KDA Scheme 1":    [24.8607, 67.0104],
  "North Nazimabad": [24.9253, 67.0480],
  "Nazimabad":       [24.9100, 67.0380],
  "Liaquatabad":     [24.9000, 67.0600],
  "Orangi Town":     [24.9500, 66.9900],
  "Korangi":         [24.8200, 67.1300],
  "Defence":         [24.7947, 67.0620],
  "Saddar":          [24.8560, 67.0100],
  "Malir":           [24.8740, 67.1924],
  "Landhi":          [24.8500, 67.1700],
};

const DEFAULT_CENTER: [number, number] = [24.8607, 67.0104];
const RADIUS_OPTIONS = [1, 3, 5, 10, 20] as const;

// Dynamic import – no SSR for Leaflet
const MapView = dynamic(() => import("@/components/map/MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-gray-100">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-magenta-500 border-t-transparent" />
        <p className="text-sm text-gray-500">Loading map…</p>
      </div>
    </div>
  ),
});

function SalonListItem({
  salon,
  isSelected,
  onClick,
  onBook,
  onGetRoute,
  routing,
  routeResult,
  routeError,
}: {
  salon: NearbySalon;
  isSelected: boolean;
  onClick: () => void;
  onBook: (salon: NearbySalon) => void;
  onGetRoute: (salon: NearbySalon) => void;
  routing: boolean;
  routeResult: RouteResult | null;
  routeError: string;
}) {
  const router = useRouter();
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();
  const open = isSalonOpen(salon);
  return (
    <div
      data-salon-id={salon.id}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-xl border p-3 transition-all",
        isSelected
          ? "border-brand-magenta-400 bg-brand-magenta-50 shadow-md"
          : "border-gray-100 bg-white hover:border-brand-purple-200 hover:shadow-sm"
      )}
    >
      <div className="flex gap-3">
        {salon.logoUrl ? (
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-gray-100">
            <Image
              src={salon.logoUrl}
              alt={salon.name}
              fill
              sizes="56px"
              className="object-contain p-1.5"
            />
          </div>
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-purple-100 text-lg font-bold text-brand-purple-700">
            {getInitials(salon.name)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1">
            <p className="truncate text-sm font-semibold text-gray-900">{salon.name}</p>
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                open
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-600"
              )}
            >
              {open ? "OPEN" : "BUSY"}
            </span>
          </div>
          <p className="truncate text-xs text-gray-500">{salon.address}</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="flex items-center gap-0.5 text-xs text-amber-500">
              <Star className="h-3 w-3 fill-current" />
              {salon.rating}
            </span>
            {salon._distKm !== undefined && (
              <span className="text-xs text-gray-400">{salon._distKm.toFixed(1)} km</span>
            )}
          </div>
        </div>
      </div>
      {isSelected && (
        <>
          <div className="mt-2 flex gap-2">
            <button
              className="flex-1 rounded-lg bg-brand-magenta-500 py-1.5 text-xs font-semibold text-white hover:bg-brand-magenta-600"
              onClick={(e) => { e.stopPropagation(); requireAuth(() => onBook(salon)); }}
            >
              Book Now
            </button>
            <button
              className="rounded-lg border border-brand-purple-300 px-3 py-1.5 text-xs font-semibold text-brand-purple-600 hover:bg-brand-purple-50"
              onClick={(e) => { e.stopPropagation(); requireAuth(() => router.push(`/salon/${salon.slug}`)); }}
            >
              View Details
            </button>
            <button
              aria-label="Get route"
              title="Get route"
              className="flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60"
              disabled={routing}
              onClick={(e) => { e.stopPropagation(); onGetRoute(salon); }}
            >
              {routing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Route className="h-3.5 w-3.5" />}
            </button>
          </div>
          {routeResult && (
            <div className="mt-2 flex items-center gap-3 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-purple-700 ring-1 ring-brand-purple-100">
              <span className="flex items-center gap-1"><Navigation className="h-3 w-3" /> {routeResult.distanceKm} km road</span>
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> ~{routeResult.durationMin} min</span>
            </div>
          )}
          {routeError && (
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-red-500">
              <AlertTriangle className="h-3 w-3 shrink-0" /> {routeError}
            </p>
          )}
        </>
      )}

      {/* Login prompt for unauthenticated users */}
      <LoginPromptModal
        open={showLoginModal}
        onClose={closeLoginModal}
        redirectTo="/map"
      />
    </div>
  );
}

/**
 * Mobile-only bottom sheet — slides up from the bottom when a parlour marker
 * is tapped, showing the same book/view/route actions as the desktop
 * sidebar's expanded list item. Dismissible by dragging the handle down,
 * tapping the backdrop, or the close button.
 */
function MobileSalonSheet({
  salon,
  onClose,
  onBook,
  onViewDetails,
  onGetRoute,
  routing,
  routeResult,
  routeError,
}: {
  salon: NearbySalon | null;
  onClose: () => void;
  onBook: (salon: NearbySalon) => void;
  onViewDetails: (salon: NearbySalon) => void;
  onGetRoute: (salon: NearbySalon) => void;
  routing: boolean;
  routeResult: RouteResult | null;
  routeError: string;
}) {
  // Keep rendering the last salon's details while the close animation plays,
  // so the sheet doesn't go blank mid-slide-down.
  const [displayedSalon, setDisplayedSalon] = useState<NearbySalon | null>(null);
  const [dragY, setDragY] = useState(0);
  const draggingRef = useRef(false);
  const startYRef = useRef(0);

  useEffect(() => {
    if (salon) {
      setDisplayedSalon(salon);
      setDragY(0);
    }
  }, [salon]);

  const open = Boolean(salon);

  function onDragStart(e: ReactPointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    startYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onDragMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const delta = e.clientY - startYRef.current;
    if (delta > 0) setDragY(delta);
  }
  function onDragEnd() {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (dragY > 90) onClose();
    else setDragY(0);
  }

  const salonToShow = displayedSalon;

  return (
    <>
      {/* Backdrop — tap to dismiss */}
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 z-30 bg-black/20 transition-opacity duration-300 lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 z-40 lg:hidden",
          "transition-transform duration-300 ease-out",
          open ? "translate-y-0" : "translate-y-full"
        )}
        style={open && dragY ? { transform: `translateY(${dragY}px)`, transitionDuration: "0ms" } : undefined}
        onTransitionEnd={() => {
          if (!open) setDisplayedSalon(null);
        }}
      >
        {salonToShow && (
          <div className="mx-auto max-w-md rounded-t-2xl bg-white shadow-2xl">
            {/* Drag handle */}
            <div
              className="flex touch-none cursor-grab flex-col items-center gap-2 pb-1 pt-2.5 active:cursor-grabbing"
              onPointerDown={onDragStart}
              onPointerMove={onDragMove}
              onPointerUp={onDragEnd}
              onPointerCancel={onDragEnd}
            >
              <span className="h-1.5 w-10 rounded-full bg-gray-300" />
            </div>

            <div className="px-4 pb-5 pt-1">
              <div className="flex items-start gap-3">
                {salonToShow.logoUrl ? (
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-gray-100">
                    <Image
                      src={salonToShow.logoUrl}
                      alt={salonToShow.name}
                      fill
                      sizes="56px"
                      className="object-contain p-1.5"
                    />
                  </div>
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-purple-100 text-lg font-bold text-brand-purple-700">
                    {getInitials(salonToShow.name)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-base font-bold text-gray-900">{salonToShow.name}</h3>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        isSalonOpen(salonToShow) ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
                      )}
                    >
                      {isSalonOpen(salonToShow) ? "OPEN" : "BUSY"}
                    </span>
                  </div>
                  <p className="truncate text-xs text-gray-500">{salonToShow.address}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="flex items-center gap-0.5 text-xs text-amber-500">
                      <Star className="h-3 w-3 fill-current" />
                      {salonToShow.rating}
                    </span>
                    {salonToShow._distKm !== undefined && (
                      <span className="text-xs text-gray-400">{salonToShow._distKm.toFixed(1)} km</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close"
                  className="shrink-0 rounded-full p-1 text-gray-400 hover:bg-gray-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => onBook(salonToShow)}
                  className="flex-1 rounded-lg bg-brand-magenta-500 py-2 text-sm font-semibold text-white hover:bg-brand-magenta-600"
                >
                  Book Now
                </button>
                <button
                  onClick={() => onViewDetails(salonToShow)}
                  className="rounded-lg border border-brand-purple-300 px-3 py-2 text-sm font-semibold text-brand-purple-600 hover:bg-brand-purple-50"
                >
                  View Details
                </button>
                <button
                  aria-label="Get route"
                  title="Get route"
                  disabled={routing}
                  onClick={() => onGetRoute(salonToShow)}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60"
                >
                  {routing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Route className="h-4 w-4" />}
                </button>
              </div>

              {routeResult && (
                <div className="mt-2 flex items-center gap-3 rounded-lg bg-gray-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-purple-700 ring-1 ring-brand-purple-100">
                  <span className="flex items-center gap-1">
                    <Navigation className="h-3 w-3" /> {routeResult.distanceKm} km road
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> ~{routeResult.durationMin} min
                  </span>
                </div>
              )}
              {routeError && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-red-500">
                  <AlertTriangle className="h-3 w-3 shrink-0" /> {routeError}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/**
 * The "where am I searching from" controls — quick area select, GPS, and a
 * custom-address search box with live Google-Maps-style suggestions.
 * Rendered in two places (the always-visible mobile bar above the map, and
 * the desktop sidebar) so it owns its own suggestions-dropdown state; only
 * the actually-applied location lives in the parent.
 */
function LocationSearchBar({
  selectedArea,
  onSelectArea,
  useMyLocation,
  onUseMyLocation,
  customQuery,
  onCustomQueryChange,
  onSelectSuggestion,
  onSubmitCustomLocation,
  geocoding,
  geoHint,
}: {
  selectedArea: string;
  onSelectArea: (area: string) => void;
  useMyLocation: boolean;
  onUseMyLocation: () => void;
  customQuery: string;
  onCustomQueryChange: (value: string) => void;
  onSelectSuggestion: (suggestion: GeocodeSuggestion) => void;
  onSubmitCustomLocation: () => void;
  geocoding: boolean;
  geoHint: string;
}) {
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Debounced search-as-you-type, Google-Maps style.
  useEffect(() => {
    const q = customQuery.trim();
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
  }, [customQuery]);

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

  function pickSuggestion(s: GeocodeSuggestion) {
    onSelectSuggestion(s);
    setSuggestions([]);
    setShowSuggestions(false);
  }

  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
        Select Center Location
      </p>
      <div className="relative mt-1">
        <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-magenta-500" />
        <select
          value={selectedArea}
          onChange={(e) => onSelectArea(e.target.value)}
          className="w-full appearance-none rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-sm font-semibold text-gray-800 focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
        >
          {KARACHI_AREAS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
      </div>

      {/* Use My Location */}
      <button
        onClick={onUseMyLocation}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-brand-purple-200 py-1.5 text-xs font-semibold text-brand-purple-600 transition hover:bg-brand-purple-50"
      >
        <Crosshair className="h-3.5 w-3.5" />
        {useMyLocation ? "Using Your Location" : "Use My Location"}
      </button>

      {/* Custom location input (manual address entry, with live suggestions) */}
      <div ref={searchBoxRef} className="relative mt-2">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={customQuery}
          onChange={(e) => {
            onCustomQueryChange(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (suggestions[0]) pickSuggestion(suggestions[0]);
              else onSubmitCustomLocation();
            } else if (e.key === "Escape") {
              setShowSuggestions(false);
            }
          }}
          placeholder="Search a custom location…"
          className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-16 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
        />
        <button
          onClick={onSubmitCustomLocation}
          disabled={geocoding}
          className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-md bg-brand-magenta-500 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-brand-magenta-600 disabled:opacity-60"
        >
          {geocoding || searching ? <Loader2 className="h-3 w-3 animate-spin" /> : "Go"}
        </button>

        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg">
            {suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => pickSuggestion(s)}
                className="flex w-full items-start gap-2 px-3.5 py-2.5 text-left text-sm hover:bg-brand-purple-50"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-magenta-500" />
                <span className="min-w-0 truncate">{s.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {geoHint && (
        <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] text-brand-purple-700">
          <MapPin className="h-3 w-3 shrink-0" />
          {geoHint}
        </p>
      )}
    </div>
  );
}

function MapPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const areaParam = searchParams.get("area") ?? "";
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();

  const [selectedArea, setSelectedArea] = useState(areaParam || "KDA Scheme 1");
  // Starts at the tightest tier — the auto-expand effect below only steps it
  // out to the next one if nothing turns up within it.
  const [radiusKm, setRadiusKm] = useState(1);
  const [mapStyle, setMapStyle] = useState<MapStyleMode>("streets");
  const [selectedSalonId, setSelectedSalonId] = useState<string | null>(null);
  const [useMyLocation, setUseMyLocation] = useState(false);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [bookingSalon, setBookingSalon] = useState<Salon | null>(null);
  // "Get Route" state — one route active at a time. `routeSalonId` tags which
  // salon the current result/error belongs to, so switching the selected
  // salon without re-requesting a route never shows a stale one.
  const [loadingRouteSalonId, setLoadingRouteSalonId] = useState<string | null>(null);
  const [routeSalonId, setRouteSalonId] = useState<string | null>(null);
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [routeGeometry, setRouteGeometry] = useState<{ type: "LineString"; coordinates: [number, number][] } | null>(null);
  const [routeError, setRouteError] = useState("");
  // Below lg the filter/list sidebar is a slide-in drawer instead of a
  // permanent 288px-wide panel — on a phone that fixed width used to eat
  // most of the screen and leave the map a sliver.
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Custom-location input: forward-geocode a typed address/area → set center.
  const [customQuery, setCustomQuery] = useState("");
  const [geocoding, setGeocoding] = useState(false);
  const [geoHint, setGeoHint] = useState("");

  // Real service menu for the parlour being booked, from GET /salons/:id/services
  const {
    data: salonServices,
    isLoading: isServicesLoading,
    isError: isServicesError,
    refetch: refetchServices,
  } = useSalonServices(bookingSalon?.id ?? "");
  const bookingServices: Service[] = salonServices ?? [];

  // Staff list for the parlour being booked — without this, the wizard's
  // "preferred staff" step silently never rendered (it only shows when
  // `staff.length > 0`), so a client booking from the map could never pick
  // a specific stylist the way booking from the salon's own page can.
  const { data: bookingStaffData } = useSalonStaff(bookingSalon?.id ?? "");
  const bookingStaff = bookingStaffData ?? [];

  // userCoords is the single source of truth once set (GPS, custom search, or
  // map click); otherwise fall back to the selected predefined area.
  const center: [number, number] =
    userCoords ?? AREA_COORDS[selectedArea] ?? DEFAULT_CENTER;

  // A route is only ever valid for the search center it was computed from —
  // clear it whenever the center moves so the map/list never show a stale line.
  useEffect(() => {
    setRouteSalonId(null);
    setRouteResult(null);
    setRouteGeometry(null);
    setRouteError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1]]);

  // Fetch parlours within the selected radius from our Haversine + bounding-box
  // indexed endpoint (GET /salons/nearby). Query key must start with
  // ["salons","nearby"] so the socket layer can patch it live on salon:status events.
  const {
    data: nearbyData,
    isLoading: isNearbyLoading,
    isError: isNearbyError,
  } = useQuery({
    queryKey: ["salons", "nearby", center[0], center[1], radiusKm],
    queryFn: () =>
      salonsApi
        .nearby(center[0], center[1], radiusKm)
        .then((r) => r.data as (Salon & { distance_km: number; isAcceptingBookings?: boolean })[]),
    retry: 1,
    // Keep the previous parlours on screen while a refetch is in flight,
    // so markers never flicker away during the periodic refresh.
    placeholderData: keepPreviousData,
    // Keep results fresh so the map always reflects live parlour availability
    refetchInterval: 60_000,
  });

  // Real parlours within the radius, straight from the /salons/nearby endpoint
  // — sorted nearest first. The live “accepting bookings” state is patched
  // in real-time by the socket layer (useSocket → salon:status event).
  const displaySalons = useMemo<NearbySalon[]>(() => {
    return (nearbyData ?? [])
      .map((s) => ({ ...s, _distKm: s.distance_km }))
      .sort((a, b) => (a._distKm ?? 0) - (b._distKm ?? 0));
  }, [nearbyData]);

  // Auto-expand the search radius when the client has set a real location of
  // their own (GPS, a searched address, or a map click — anything beyond
  // just the default preset-area view) and nothing turned up nearby — every
  // 10s, step out to the next radius tier (the circle + map already animate
  // smoothly via MapView's fitBounds) until something is found or we hit the
  // widest tier.
  const nextAutoRadius = RADIUS_OPTIONS.find((km) => km > radiusKm);
  const autoExpanding = Boolean(userCoords) && !isNearbyLoading && displaySalons.length === 0 && Boolean(nextAutoRadius);
  useEffect(() => {
    if (!autoExpanding || !nextAutoRadius) return;
    const timer = setTimeout(() => setRadiusKm(nextAutoRadius), 10_000);
    return () => clearTimeout(timer);
  }, [autoExpanding, nextAutoRadius]);

  // Default markers: EVERY approved parlour appears on the map even before a
  // search, with the nearby radius results layered on top. Markers within the
  // radius keep their live open/busy styling; those outside are shown dimmed.
  const { data: allSalons } = useQuery<Salon[]>({
    queryKey: ["salons", "all"],
    queryFn: () => salonsApi.all().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });

  // Salons passed to the map: all approved parlours, with open/busy reflecting
  // live accepting-bookings state; non-nearby ones render as “closed”/dimmed.
  const mapSalons = useMemo(() => {
    const merged = (allSalons ?? []).map((s) => {
      const nearby = displaySalons.find((n) => n.id === s.id);
      return {
        ...s,
        isOpenNow: nearby ? isSalonOpen(nearby) : false,
        isAcceptingBookings: nearby?.isAcceptingBookings ?? false,
        // Drives marker color + the continuous bounce on the map — present
        // in displaySalons means it came back from /salons/nearby, i.e. it's
        // inside the current search radius.
        isWithinRadius: Boolean(nearby),
      };
    });
    // Always include nearby results even if /all hasn't loaded yet.
    const ids = new Set(merged.map((s) => s.id));
    displaySalons
      .filter((s) => !ids.has(s.id))
      .forEach((s) =>
        merged.push({
          ...s,
          isOpenNow: isSalonOpen(s),
          isAcceptingBookings: s.isAcceptingBookings ?? false,
          isWithinRadius: true,
        })
      );
    return merged;
  }, [allSalons, displaySalons]);

  // The salon behind a marker tap — drives the mobile bottom sheet. Prefer
  // the /nearby result (has distance); fall back to the merged map list for
  // markers outside the current radius.
  const selectedSalonForSheet = useMemo<NearbySalon | null>(() => {
    if (!selectedSalonId) return null;
    return (
      displaySalons.find((s) => s.id === selectedSalonId) ??
      (mapSalons.find((s) => s.id === selectedSalonId) as NearbySalon | undefined) ??
      null
    );
  }, [selectedSalonId, displaySalons, mapSalons]);

  // The "Nearby Parlours" list is normally just the /salons/nearby results,
  // but tapping ANY pin on the map — including one outside the current
  // radius, shown dimmed — should still surface that parlour in the list
  // instead of only highlighting it on the map with nothing to show for it
  // in the sidebar. Adds the tapped one in when it isn't already there;
  // leaves the true radius-only `displaySalons` alone everywhere else
  // (auto-expand logic, the "N within Xkm" stat) so those stay accurate.
  const sidebarSalons = useMemo<NearbySalon[]>(() => {
    if (!selectedSalonId || displaySalons.some((s) => s.id === selectedSalonId)) {
      return displaySalons;
    }
    const clicked = mapSalons.find((s) => s.id === selectedSalonId) as NearbySalon | undefined;
    return clicked ? [...displaySalons, clicked] : displaySalons;
  }, [displaySalons, mapSalons, selectedSalonId]);

  function handleGetMyLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserCoords(coords);
        setUseMyLocation(true);
        // Reverse-geocode the GPS point so the location reads as a real address.
        reverseGeocode(coords[0], coords[1]).then((geo) => {
          if (geo) {
            setCustomQuery(geo.shortLabel);
            setGeoHint(geo.shortLabel);
          }
        });
      },
      () => alert("Location access denied.")
    );
  }

  // Road route from the current search center to a selected parlour. Only
  // ever requested for the one salon the user picked — never in bulk.
  async function handleGetRoute(salon: NearbySalon) {
    setLoadingRouteSalonId(salon.id);
    setRouteSalonId(salon.id);
    setRouteError("");
    setRouteResult(null);
    setRouteGeometry(null);
    try {
      const { data } = await directionsApi.route(center[0], center[1], salon.lat, salon.lng);
      setRouteResult({ distanceKm: data.distanceKm, durationMin: data.durationMin });
      setRouteGeometry(data.geometry);
    } catch (err: any) {
      setRouteError(err?.response?.data?.message ?? "Couldn't calculate a route right now.");
    } finally {
      setLoadingRouteSalonId(null);
    }
  }

  // Selecting a different salon (or deselecting) invalidates any route drawn
  // for the previous one so the map/list never shows a stale result.
  function selectSalon(id: string | null) {
    setSelectedSalonId(id);
    setRouteSalonId(null);
    setRouteResult(null);
    setRouteGeometry(null);
    setRouteError("");
  }

  // Picking a parlour — from a map marker or the sidebar list — both selects
  // it (which scrolls it into view in the side panel, see the effect below)
  // AND immediately fetches directions to it, instead of making the user
  // click a separate "Get Route" button first. Clicking the already-selected
  // one again just deselects it, same as before.
  function selectAndRoute(salon: NearbySalon | Salon) {
    const alreadySelected = selectedSalonId === salon.id;
    selectSalon(alreadySelected ? null : salon.id);
    if (!alreadySelected) handleGetRoute(salon as NearbySalon);
  }

  // Scrolls the selected parlour's card into view in whichever list is
  // actually visible (desktop sidebar or the mobile filters drawer) — the
  // "click a pin, see its details on the side" behaviour.
  useEffect(() => {
    if (!selectedSalonId) return;
    const raf = requestAnimationFrame(() => {
      document.querySelectorAll(`[data-salon-id="${selectedSalonId}"]`).forEach((el) => {
        if ((el as HTMLElement).offsetParent !== null) {
          el.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [selectedSalonId]);

  // Manual custom-location entry: forward-geocode the typed address and centre
  // the map + search radius on it. Also used by the map click handler.
  async function handleCustomLocation(query?: string) {
    const q = (query ?? customQuery).trim();
    if (!q) return;
    setGeocoding(true);
    setGeoHint("");
    try {
      const geo = await forwardGeocode(q);
      if (!geo) {
        setGeoHint("Couldn't find that place. Try a more specific address.");
        return;
      }
      setCustomQuery(geo.shortLabel || geo.label);
      setGeoHint(geo.shortLabel || geo.label);
      setSelectedArea("");
      setUseMyLocation(false);
      setUserCoords([geo.lat, geo.lng]);
    } finally {
      setGeocoding(false);
    }
  }

  // Clicking the map drops a custom location pin + reverse-geocodes it.
  function handleMapClick(latlng: { lat: number; lng: number }) {
    setSelectedArea("");
    setUseMyLocation(false);
    setUserCoords([latlng.lat, latlng.lng]);
    reverseGeocode(latlng.lat, latlng.lng).then((geo) => {
      if (geo) {
        setCustomQuery(geo.shortLabel);
        setGeoHint(geo.shortLabel);
      }
    });
  }

  // A suggestion picked from LocationSearchBar's dropdown.
  function handleSelectSuggestion(s: GeocodeSuggestion) {
    const label = s.shortLabel || s.label;
    setCustomQuery(label);
    setGeoHint(label);
    setSelectedArea("");
    setUseMyLocation(false);
    setUserCoords([s.lat, s.lng]);
  }

  // "Book Now" / "View" from a map marker's popup — same auth-gated flow as
  // the sidebar list's buttons.
  function handleBookFromMap(salon: Salon) {
    requireAuth(() => setBookingSalon(salon));
  }
  function handleViewDetailsFromMap(salon: Salon) {
    requireAuth(() => router.push(`/salon/${salon.slug}`));
  }

  const locationBarProps = {
    selectedArea,
    onSelectArea: (area: string) => {
      setSelectedArea(area);
      setUseMyLocation(false);
      setUserCoords(null);
      setCustomQuery("");
    },
    useMyLocation,
    onUseMyLocation: handleGetMyLocation,
    customQuery,
    onCustomQueryChange: setCustomQuery,
    onSelectSuggestion: handleSelectSuggestion,
    onSubmitCustomLocation: () => handleCustomLocation(),
    geocoding,
    geoHint,
  };

  // Filters only (radius, live-results hint, salon list, status bar) — used
  // by both the desktop sidebar and the mobile "Filters" drawer. The
  // location controls live separately (LocationSearchBar) since on mobile
  // they now sit permanently above the map instead of behind this drawer.
  const filtersContent = (
    <>
        {/* Radius quick-select */}
        <div className="border-b border-gray-100 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
            Search Radius
          </p>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {RADIUS_OPTIONS.map((km) => (
              <button
                key={km}
                onClick={() => setRadiusKm(km)}
                className={cn(
                  "rounded-lg py-1.5 text-xs font-bold transition-colors",
                  radiusKm === km
                    ? "bg-brand-magenta-500 text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                )}
              >
                {km}km
              </button>
            ))}
          </div>
        </div>

        {/* Within-radius hint */}
        <div className="mx-3 mt-3 flex items-start gap-2 rounded-lg border border-brand-purple-100 bg-brand-purple-50 px-3 py-2">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-purple-500" />
          <p className="text-[11px] text-brand-purple-800">
            Live results:{" "}
            <span className="font-semibold text-brand-magenta-600">
              {displaySalons.length} within {radiusKm}km
            </span>{" "}
            of {useMyLocation ? "your location" : selectedArea}.
            {autoExpanding && nextAutoRadius && (
              <span className="mt-1 flex items-center gap-1 font-medium text-brand-purple-600">
                <Loader2 className="h-3 w-3 animate-spin" />
                Nothing nearby — expanding to {nextAutoRadius}km…
              </span>
            )}
          </p>
        </div>

        {/* Salon List */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">
              Nearby Parlours{" "}
              <span className="text-brand-magenta-500">({sidebarSalons.length})</span>
            </h2>
            <button className="rounded-md p-1 hover:bg-gray-100">
              <SlidersHorizontal className="h-4 w-4 text-gray-500" />
            </button>
          </div>

          <div className="space-y-2">
            {isNearbyLoading ? (
              <LoadingSpinner className="py-12" label="Finding parlours near you…" />
            ) : isNearbyError ? (
              <div className="py-12 text-center text-sm text-gray-400">
                Couldn’t load parlours. Check your connection and try again.
              </div>
            ) : sidebarSalons.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400">
                No salons found. Try expanding the radius.
              </div>
            ) : (
              sidebarSalons.map((salon) => (
                <SalonListItem
                  key={salon.id}
                  salon={salon}
                  isSelected={selectedSalonId === salon.id}
                  onClick={() => selectAndRoute(salon)}
                  onBook={setBookingSalon}
                  onGetRoute={handleGetRoute}
                  routing={loadingRouteSalonId === salon.id}
                  routeResult={routeSalonId === salon.id ? routeResult : null}
                  routeError={routeSalonId === salon.id ? routeError : ""}
                />
              ))
            )}
          </div>
        </div>

        {/* Bottom status bar */}
        <div className="border-t border-gray-100 px-4 py-2 text-[11px] text-gray-400">
          LAT: {center[0].toFixed(4)}° N, LON: {center[1].toFixed(4)}° E &nbsp;·&nbsp;
          <span className="font-semibold text-brand-magenta-500">
            {displaySalons.length} MARKERS FOUND
          </span>
        </div>
    </>
  );

  // Desktop sidebar shows location controls + filters together, permanently
  // visible (never behind a menu).
  const sidebarContent = (
    <>
      <div className="border-b border-gray-100 px-4 py-3">
        <LocationSearchBar {...locationBarProps} />
      </div>
      {filtersContent}
    </>
  );

  return (
    <div className="flex h-[calc(100vh-64px)] flex-col overflow-hidden bg-[#FBF4F1] lg:flex-row">
      {/* Mobile-only: location controls sit directly above the map, not
          hidden behind the Filters menu. */}
      <div className="border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
        <LocationSearchBar {...locationBarProps} />
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Mobile/tablet filters drawer (radius + parlour list) */}
        {filtersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setFiltersOpen(false)}
            />
            <aside className="relative flex h-full w-72 max-w-[85vw] flex-col overflow-hidden bg-white shadow-xl animate-in slide-in-from-left">
              <button
                onClick={() => setFiltersOpen(false)}
                className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-1 text-gray-400 hover:bg-gray-100"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
              {filtersContent}
            </aside>
          </div>
        )}

        {/* Desktop + tablet-landscape sidebar */}
        <aside className="hidden w-72 shrink-0 flex-col overflow-hidden border-r border-gray-200 bg-white shadow-sm lg:flex">
          {sidebarContent}
        </aside>

        {/* ── Map ── */}
        <div className="relative flex-1">
          {/* Mobile/tablet filters toggle */}
          <button
            onClick={() => setFiltersOpen(true)}
            className="absolute left-4 top-4 z-20 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-gray-700 shadow-lg lg:hidden"
          >
            <Menu className="h-4 w-4" />
            Filters
            <span className="rounded-full bg-brand-magenta-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {sidebarSalons.length}
            </span>
          </button>

          <MapView
            center={center}
            radiusKm={radiusKm}
            mapStyle={mapStyle}
            salons={mapSalons}
            selectedSalonId={selectedSalonId}
            routeGeometry={routeGeometry}
            onSalonClick={(s) => selectAndRoute(s as NearbySalon)}
            onMapClick={handleMapClick}
            onBookSalon={handleBookFromMap}
            onViewDetails={handleViewDetailsFromMap}
          />

          {/* Mobile: parlour details slide up from the bottom on marker tap */}
          <MobileSalonSheet
            salon={selectedSalonForSheet}
            onClose={() => selectSalon(null)}
            onBook={handleBookFromMap}
            onViewDetails={handleViewDetailsFromMap}
            onGetRoute={handleGetRoute}
            routing={loadingRouteSalonId === selectedSalonForSheet?.id}
            routeResult={routeSalonId === selectedSalonForSheet?.id ? routeResult : null}
            routeError={routeSalonId === selectedSalonForSheet?.id ? routeError : ""}
          />

        {/* Current view badge */}
        <div className="absolute bottom-6 left-4 rounded-xl border border-gray-200 bg-white/95 px-4 py-2 shadow-lg backdrop-blur-sm">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Current View
          </p>
          <div className="flex items-center gap-2">
            <p className="max-w-[180px] truncate text-sm font-bold text-gray-900">
              {useMyLocation
                ? "My Location"
                : customQuery && !selectedArea
                  ? customQuery
                  : selectedArea}
            </p>
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">
              STABLE
            </span>
          </div>
        </div>

        {/* Custom-location hint badge */}
        <div className="absolute bottom-20 left-4 rounded-xl border border-brand-purple-200 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-brand-purple-700 shadow backdrop-blur-sm">
          Tip: click anywhere on the map to set a custom location
        </div>

        {/* Expand search button */}
        <button
          onClick={() =>
            setRadiusKm((r) => {
              const next = RADIUS_OPTIONS.find((km) => km > r);
              return next ?? RADIUS_OPTIONS[RADIUS_OPTIONS.length - 1];
            })
          }
          className="absolute bottom-6 right-4 flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-brand-magenta-600"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          EXPAND SEARCH
        </button>

        {/* Recenter on my location / toggle satellite view */}
        <div className="absolute bottom-20 right-4 flex flex-col gap-1">
          <button
            onClick={handleGetMyLocation}
            title="Use my current location"
            aria-label="Use my current location"
            className="rounded-xl border border-gray-200 bg-white p-2.5 shadow-md hover:bg-gray-50"
          >
            <Navigation className="h-4 w-4 text-gray-600" />
          </button>
          <button
            onClick={() => setMapStyle((s) => (s === "satellite" ? "streets" : "satellite"))}
            title={mapStyle === "satellite" ? "Switch to streets view" : "Switch to satellite view"}
            aria-label={mapStyle === "satellite" ? "Switch to streets view" : "Switch to satellite view"}
            aria-pressed={mapStyle === "satellite"}
            className={cn(
              "rounded-xl border p-2.5 shadow-md transition-colors",
              mapStyle === "satellite"
                ? "border-brand-magenta-400 bg-brand-magenta-50"
                : "border-gray-200 bg-white hover:bg-gray-50"
            )}
          >
            <Layers className={cn("h-4 w-4", mapStyle === "satellite" ? "text-brand-magenta-600" : "text-gray-600")} />
          </button>
        </div>
      </div>
      </div>

      {/* 3-step booking flow */}
      {bookingSalon && (
        <BookingWizard
          open={Boolean(bookingSalon)}
          onClose={() => setBookingSalon(null)}
          salon={bookingSalon}
          services={bookingServices}
          servicesLoading={isServicesLoading}
          servicesError={isServicesError}
          onRetryServices={refetchServices}
          staff={bookingStaff}
        />
      )}

      {/* Login prompt for "Book Now"/"View" clicked from a map marker popup */}
      <LoginPromptModal open={showLoginModal} onClose={closeLoginModal} redirectTo="/map" />
    </div>
  );
}

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100vh-64px)] items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-magenta-500 border-t-transparent" />
        </div>
      }
    >
      <MapPageContent />
    </Suspense>
  );
}
