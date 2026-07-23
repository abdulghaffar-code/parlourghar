"use client";

import { Suspense, useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import {
  MapPin, SlidersHorizontal, Star, Clock, Navigation,
  ChevronDown, Info, Layers, Crosshair, ExternalLink,
} from "lucide-react";
import { MOCK_SALONS, MOCK_SERVICES, KARACHI_AREAS } from "@/lib/mock-data";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { salonsApi } from "@/lib/api-client";
import type { Salon } from "@/types";
import { cn } from "@/lib/utils";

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

function haversineKm(a: [number, number], b: [number, number]) {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a[0] * Math.PI) / 180) *
      Math.cos((b[0] * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(h));
}

function SalonListItem({
  salon,
  isSelected,
  onClick,
  onBook,
}: {
  salon: NearbySalon;
  isSelected: boolean;
  onClick: () => void;
  onBook: (salon: NearbySalon) => void;
}) {
  const router = useRouter();
  const open = isSalonOpen(salon);
  return (
    <div
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-xl border p-3 transition-all",
        isSelected
          ? "border-brand-magenta-400 bg-brand-magenta-50 shadow-md"
          : "border-gray-100 bg-white hover:border-brand-purple-200 hover:shadow-sm"
      )}
    >
      <div className="flex gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={salon.coverImage}
          alt={salon.name}
          className="h-14 w-14 shrink-0 rounded-lg object-cover"
        />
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
        <div className="mt-2 flex gap-2">
          <button
            className="flex-1 rounded-lg bg-brand-magenta-500 py-1.5 text-xs font-semibold text-white hover:bg-brand-magenta-600"
            onClick={(e) => { e.stopPropagation(); onBook(salon); }}
          >
            Book Appointment
          </button>
          <button
            className="rounded-lg border border-brand-purple-300 px-3 py-1.5 text-xs font-semibold text-brand-purple-600 hover:bg-brand-purple-50"
            onClick={(e) => { e.stopPropagation(); router.push(`/salon/${salon.slug}`); }}
          >
            View Details
          </button>
        </div>
      )}
    </div>
  );
}

function MapPageContent() {
  const searchParams = useSearchParams();
  const areaParam = searchParams.get("area") ?? "";

  const [selectedArea, setSelectedArea] = useState(areaParam || "KDA Scheme 1");
  const [radiusKm, setRadiusKm] = useState(5);
  const [selectedSalonId, setSelectedSalonId] = useState<string | null>(null);
  const [useMyLocation, setUseMyLocation] = useState(false);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [mapLanguage, setMapLanguage] = useState<"en" | "local">("local");
  const [bookingSalon, setBookingSalon] = useState<Salon | null>(null);

  const bookingServices = bookingSalon
    ? MOCK_SERVICES[bookingSalon.slug] ?? MOCK_SERVICES["zaras-signature-salon"] ?? []
    : [];

  const center: [number, number] =
    useMyLocation && userCoords
      ? userCoords
      : AREA_COORDS[selectedArea] ?? DEFAULT_CENTER;

  // Fetch parlours within the selected radius from the PostGIS-backed endpoint.
  // Query key must start with ["salons","nearby"] so the socket layer can patch
  // it live on salon:status events.
  const { data: nearbyData } = useQuery({
    queryKey: ["salons", "nearby", center[0], center[1], radiusKm],
    queryFn: () =>
      salonsApi
        .nearby(center[0], center[1], radiusKm)
        .then((r) => r.data as (Salon & { distance_km: number; isAcceptingBookings?: boolean })[]),
    retry: 1,
  });

  // Use live nearby results when available; otherwise fall back to a client-side
  // mock filter so the map still works before the PostGIS migration/seed is run.
  const displaySalons = useMemo<NearbySalon[]>(() => {
    if (nearbyData && nearbyData.length > 0) {
      return nearbyData
        .map((s) => ({ ...s, _distKm: s.distance_km }))
        .sort((a, b) => (a._distKm ?? 0) - (b._distKm ?? 0));
    }
    return MOCK_SALONS
      .map((s) => ({ ...s, _distKm: haversineKm(center, [s.lat, s.lng]) }))
      .filter((s) => s._distKm <= radiusKm)
      .sort((a, b) => a._distKm - b._distKm);
  }, [nearbyData, center, radiusKm]);

  // Salons passed to the map, with open/busy reflecting live accepting-bookings state
  const mapSalons = useMemo(
    () => displaySalons.map((s) => ({ ...s, isOpenNow: isSalonOpen(s) })),
    [displaySalons]
  );

  function handleGetMyLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords([pos.coords.latitude, pos.coords.longitude]);
        setUseMyLocation(true);
      },
      () => alert("Location access denied.")
    );
  }

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden bg-gray-50">
      {/* ── Sidebar ── */}
      <aside className="flex w-72 shrink-0 flex-col overflow-hidden border-r border-gray-200 bg-white shadow-sm">
        {/* Header */}
        <div className="border-b border-gray-100 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
            Select Center Location
          </p>
          <div className="relative mt-1">
            <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-magenta-500" />
            <select
              value={selectedArea}
              onChange={(e) => { setSelectedArea(e.target.value); setUseMyLocation(false); }}
              className="w-full appearance-none rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-sm font-semibold text-gray-800 focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
            >
              {KARACHI_AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          </div>

          {/* Use My Location */}
          <button
            onClick={handleGetMyLocation}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-brand-purple-200 py-1.5 text-xs font-semibold text-brand-purple-600 transition hover:bg-brand-purple-50"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {useMyLocation ? "Using Your Location" : "Use My Location"}
          </button>

          {/* Map label language */}
          <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1">
            <button
              onClick={() => setMapLanguage("en")}
              className={cn(
                "rounded-md py-1.5 text-xs font-semibold transition-colors",
                mapLanguage === "en" ? "bg-white text-brand-purple-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              English
            </button>
            <button
              onClick={() => setMapLanguage("local")}
              className={cn(
                "rounded-md py-1.5 text-xs font-semibold transition-colors",
                mapLanguage === "local" ? "bg-white text-brand-purple-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              اردو
            </button>
          </div>
        </div>

        {/* Radius slider */}
        <div className="border-b border-gray-100 px-4 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
              Search Radius
            </p>
            <span className="rounded-full bg-brand-purple-100 px-2 py-0.5 text-xs font-bold text-brand-purple-700">
              {radiusKm}.0 KM
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={20}
            step={1}
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="mt-2 w-full accent-brand-magenta-500"
          />
          <div className="flex justify-between text-[10px] text-gray-400">
            <span>1km</span>
            <span>20km</span>
          </div>
        </div>

        {/* Within-radius hint */}
        <div className="mx-3 mt-3 flex items-start gap-2 rounded-lg border border-brand-purple-100 bg-brand-purple-50 px-3 py-2">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-purple-500" />
          <p className="text-[11px] text-brand-purple-800">
            Live results —{" "}
            <span className="font-semibold text-brand-magenta-600">
              {displaySalons.length} within {radiusKm}km
            </span>{" "}
            of {useMyLocation ? "your location" : selectedArea}.
          </p>
        </div>

        {/* Salon List */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-900">
              Nearby Parlours{" "}
              <span className="text-brand-magenta-500">({displaySalons.length})</span>
            </h2>
            <button className="rounded-md p-1 hover:bg-gray-100">
              <SlidersHorizontal className="h-4 w-4 text-gray-500" />
            </button>
          </div>

          <div className="space-y-2">
            {displaySalons.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400">
                No salons found. Try expanding the radius.
              </div>
            ) : (
              displaySalons.map((salon) => (
                <SalonListItem
                  key={salon.id}
                  salon={salon}
                  isSelected={selectedSalonId === salon.id}
                  onClick={() =>
                    setSelectedSalonId((prev) => (prev === salon.id ? null : salon.id))
                  }
                  onBook={setBookingSalon}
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
      </aside>

      {/* ── Map ── */}
      <div className="relative flex-1">
        <MapView
          center={center}
          radiusKm={radiusKm}
          salons={mapSalons}
          selectedSalonId={selectedSalonId}
          onSalonClick={(s) =>
            setSelectedSalonId((prev) => (prev === s.id ? null : s.id))
          }
          language={mapLanguage}
        />

        {/* Current view badge */}
        <div className="absolute bottom-6 left-4 rounded-xl border border-gray-200 bg-white/95 px-4 py-2 shadow-lg backdrop-blur-sm">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Current View
          </p>
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-gray-900">
              {useMyLocation ? "My Location" : selectedArea}
            </p>
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">
              STABLE
            </span>
          </div>
        </div>

        {/* Expand search button */}
        <button
          onClick={() => setRadiusKm((r) => Math.min(r + 5, 20))}
          className="absolute bottom-6 right-4 flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-4 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-brand-magenta-600"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          EXPAND SEARCH
        </button>

        {/* Layer toggle (decorative) */}
        <div className="absolute bottom-20 right-4 flex flex-col gap-1">
          <button className="rounded-xl border border-gray-200 bg-white p-2.5 shadow-md hover:bg-gray-50">
            <Navigation className="h-4 w-4 text-gray-600" />
          </button>
          <button className="rounded-xl border border-gray-200 bg-white p-2.5 shadow-md hover:bg-gray-50">
            <Layers className="h-4 w-4 text-gray-600" />
          </button>
        </div>
      </div>

      {/* 3-step booking flow */}
      {bookingSalon && (
        <BookingWizard
          open={Boolean(bookingSalon)}
          onClose={() => setBookingSalon(null)}
          salon={bookingSalon}
          services={bookingServices}
        />
      )}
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
