"use client";
import { useEffect, useRef, useState } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import { Navigation, Route, Loader2, Clock, AlertTriangle } from "lucide-react";
import { directionsApi } from "@/lib/api-client";
import { MAPBOX_STYLE, isMapboxConfigured, loadMapboxGl } from "@/lib/mapbox";
import { getPositionWithFallback } from "@/lib/geolocation";
import type { Salon } from "@/types";

interface SalonLocationMapProps {
  salon: Salon;
}

const ROUTE_SOURCE = "salon-route";
const ROUTE_LAYER = "salon-route-line";

/**
 * Pin preview of where the salon actually is, plus an in-app "Get Route"
 * that asks for the client's location, fetches a real road route from the
 * Mapbox Directions API (via our backend proxy), draws it on the map, and
 * shows the road distance + ETA. "Open in Google Maps" stays as a fallback
 * for people who just want turn-by-turn nav in their own maps app.
 */
export function SalonLocationMap({ salon }: SalonLocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const originMarkerRef = useRef<any>(null);
  const loadedRef = useRef(false);
  const hasCoords = Boolean(salon.lat && salon.lng);

  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState("");
  const [route, setRoute] = useState<{ distanceKm: number; durationMin: number } | null>(null);
  // The client's own coordinates, once "Get Route" resolves them — reused as
  // an explicit &origin= on the Google Maps link below so it opens with
  // the exact position we already confirmed, instead of asking Google Maps
  // to re-detect location itself (a separate permission grant on their
  // domain, which is why it used to show the wrong/no starting point).
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Mapbox GL is a ~500KB module (plus its own tile/font/style requests on
  // top) — this "Location" section sits well below the fold on every salon
  // page, but the map used to start loading the instant the page mounted,
  // competing with everything else for the main thread during initial
  // render (a major contributor to a very poor Lighthouse performance
  // score). Deferring the actual mapbox-gl load until the map container is
  // about to scroll into view fixes that without changing what the map
  // does once it's actually needed.
  const [nearViewport, setNearViewport] = useState(false);
  useEffect(() => {
    if (nearViewport || !containerRef.current) return;
    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true); // very old browser — fail open rather than never loading the map
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      // A 400px margin turned out to be larger than a typical mobile
      // viewport itself — IntersectionObserver evaluates its target
      // immediately against the *current* scroll position when observe()
      // is called, so on most phones that margin already covered the
      // "Location" section on initial load, defeating the whole point (a
      // Lighthouse re-run after this fix first shipped showed mapbox-gl
      // still loading immediately, confirming this). A small margin still
      // gives the fetch a tiny head start without triggering before a real
      // scroll happens.
      { rootMargin: "50px" }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [nearViewport]);

  useEffect(() => {
    if (!hasCoords || !containerRef.current || !isMapboxConfigured || !nearViewport) return;
    if (mapRef.current) return;

    let cancelled = false;
    const coords: [number, number] = [salon.lng, salon.lat];

    loadMapboxGl().then((mb) => {
      if (cancelled || !containerRef.current) return;

      const map = new mb.Map({
        container: containerRef.current,
        style: MAPBOX_STYLE,
        center: coords,
        zoom: 15,
        attributionControl: false,
        interactive: true,
      });
      map.addControl(new mb.AttributionControl({ compact: true }));
      map.on("load", () => {
        loadedRef.current = true;
      });

      new mb.Marker({ color: "#B8536B" }).setLngLat(coords).addTo(map);
      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      try {
        mapRef.current?.remove();
      } catch {
        // ignore teardown races
      }
      mapRef.current = null;
      loadedRef.current = false;
      originMarkerRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salon.lat, salon.lng, hasCoords, nearViewport]);

  async function handleGetRoute() {
    if (!navigator.geolocation) {
      setRouteError("Location isn't supported on this browser.");
      return;
    }
    setRouting(true);
    setRouteError("");
    setRoute(null);

    // A strict high-accuracy GPS request often fails/stalls on desktops and
    // laptops without GPS hardware even when location access is granted —
    // retry once with lenient (wifi/IP) settings before treating it as a
    // real failure, instead of surfacing a confusing "access denied"-sounding
    // error the moment the first attempt hiccups.
    let pos: GeolocationPosition;
    try {
      pos = await getPositionWithFallback();
    } catch (err: any) {
      setRouting(false);
      setRouteError(
        err.code === err.PERMISSION_DENIED
          ? "Location access denied. Allow location access to get a route."
          : err.code === err.TIMEOUT
            ? "Location request timed out. Please try again."
            : "Couldn't access your location. Please try again."
      );
      return;
    }

    const originLat = pos.coords.latitude;
    const originLng = pos.coords.longitude;
    setOriginCoords({ lat: originLat, lng: originLng });
    try {
      const { data } = await directionsApi.route(originLat, originLng, salon.lat, salon.lng);
      setRoute({ distanceKm: data.distanceKm, durationMin: data.durationMin });
      await drawRoute(originLat, originLng, data.geometry);
    } catch (err: any) {
      setRouteError(err?.response?.data?.message ?? "Couldn't calculate a route right now. Please try again.");
    } finally {
      setRouting(false);
    }
  }

  async function drawRoute(originLat: number, originLng: number, geometry: { coordinates: [number, number][] }) {
    const map = mapRef.current;
    if (!map) return;
    const mb = await loadMapboxGl();

    if (!originMarkerRef.current) {
      originMarkerRef.current = new mb.Marker({ color: "#2563eb" }).setLngLat([originLng, originLat]).addTo(map);
    } else {
      originMarkerRef.current.setLngLat([originLng, originLat]);
    }

    const applyRoute = () => {
      const data = { type: "Feature" as const, properties: {}, geometry };
      const src = map.getSource(ROUTE_SOURCE);
      if (src) {
        src.setData(data);
      } else {
        map.addSource(ROUTE_SOURCE, { type: "geojson", data });
        map.addLayer({
          id: ROUTE_LAYER,
          type: "line",
          source: ROUTE_SOURCE,
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#2563eb", "line-width": 4, "line-opacity": 0.85 },
        });
      }

      const lngs = geometry.coordinates.map((c) => c[0]).concat(salon.lng, originLng);
      const lats = geometry.coordinates.map((c) => c[1]).concat(salon.lat, originLat);
      map.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: 56, maxZoom: 16, animate: true }
      );
    };

    if (loadedRef.current) applyRoute();
    else map.once("load", applyRoute);
  }

  return (
    <section>
      <h2 className="text-xl font-bold text-gray-900">Location</h2>
      <p className="mt-1 text-sm text-gray-600">{salon.address || `${salon.area}, Karachi`}</p>

      {hasCoords ? (
        <>
          {isMapboxConfigured ? (
            <div className="relative mt-3 overflow-hidden rounded-2xl border border-gray-200">
              {/* Reserves the exact space the map will render into, so there's
                  no layout shift once it loads — bg-gray-50 keeps it from
                  reading as broken while it's still off-screen and waiting. */}
              <div ref={containerRef} className="h-56 w-full bg-gray-50" />
              <a
                href={
                  originCoords
                    ? `https://www.google.com/maps/dir/?api=1&origin=${originCoords.lat},${originCoords.lng}&destination=${salon.lat},${salon.lng}&travelmode=driving`
                    : `https://www.google.com/maps/dir/?api=1&destination=${salon.lat},${salon.lng}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-purple-700 shadow-md ring-1 ring-black/5 hover:bg-brand-purple-50"
              >
                <Navigation className="h-3.5 w-3.5" />
                Open in Google Maps
              </a>
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-400">Map preview unavailable right now.</p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGetRoute}
              disabled={routing}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-purple-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-purple-800 disabled:opacity-60"
            >
              {routing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Route className="h-4 w-4" />}
              {routing ? "Finding route…" : "Get Route"}
            </button>

            {route && (
              <div className="flex items-center gap-3 rounded-xl border border-brand-purple-100 bg-brand-purple-50 px-3.5 py-2 text-xs font-semibold text-brand-purple-800">
                <span className="flex items-center gap-1">
                  <Navigation className="h-3.5 w-3.5" />
                  {route.distanceKm} km
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  ~{route.durationMin} min
                </span>
              </div>
            )}
          </div>

          {routeError && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-red-500">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
              {routeError}
            </p>
          )}
        </>
      ) : (
        <p className="mt-3 text-sm text-gray-400">Map location not available yet.</p>
      )}
    </section>
  );
}
