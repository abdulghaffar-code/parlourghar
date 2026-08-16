"use client";
import { useEffect, useRef, useState } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import type { Salon } from "@/types";
import { MAPBOX_STYLE, MAPBOX_STYLE_SATELLITE, isMapboxConfigured, loadMapboxGl, circlePolygon } from "@/lib/mapbox";

export type MapLanguage = "en" | "local";
export type MapStyleMode = "streets" | "satellite";

const RADIUS_SOURCE = "search-radius";
const RADIUS_LAYER_FILL = "search-radius-fill";
const RADIUS_LAYER_LINE = "search-radius-line";
const ROUTE_SOURCE = "nearby-route";
const ROUTE_LAYER = "nearby-route-line";

interface MapViewProps {
  /** [lat, lng] — kept in this order to match how callers already track center. */
  center: [number, number];
  radiusKm: number;
  salons: (Salon & { isWithinRadius?: boolean })[];
  selectedSalonId: string | null;
  onSalonClick: (salon: Salon) => void;
  /** Fired when the user clicks/taps the map to drop a custom location pin. */
  onMapClick?: (latlng: { lat: number; lng: number }) => void;
  language?: MapLanguage;
  /** "streets" (default) or "satellite" — the map page's "Layers" button toggles this. */
  mapStyle?: MapStyleMode;
  /** Road route geometry from the Directions API — drawn when a "Get Route" result is available. */
  routeGeometry?: { type: "LineString"; coordinates: [number, number][] } | null;
  /** "Book Now" clicked inside a marker's popup. */
  onBookSalon?: (salon: Salon) => void;
  /** "View" clicked inside a marker's popup. */
  onViewDetails?: (salon: Salon) => void;
}

// A clicked/selected marker turns pink so it's obvious which pin was tapped.
const MARKER_SELECTED_COLOR = "#EC4899";
// Within the current search radius vs. outside it — the color is the primary
// "is this one in range" signal, not open/busy status.
const MARKER_IN_RADIUS_COLOR = "#C2185B";
const MARKER_OUT_OF_RADIUS_COLOR = "#9CA3AF";

function salonMarkerEl(salon: Salon & { isWithinRadius?: boolean }, isSelected: boolean) {
  const color = isSelected
    ? MARKER_SELECTED_COLOR
    : salon.isWithinRadius
      ? MARKER_IN_RADIUS_COLOR
      : MARKER_OUT_OF_RADIUS_COLOR;
  const size = isSelected ? 36 : 28;
  const el = document.createElement("div");
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.cursor = "pointer";
  // Two nested wrappers, deliberately never on `el` itself: Mapbox owns the
  // outer element's `transform` for positioning on the map, so an animation
  // fighting over that same property would fling the pin off its actual
  // coordinate. The bounce class goes on a middle wrapper (translateY only);
  // the innermost div keeps the pin's own `rotate(-45deg)` teardrop tilt —
  // a CSS animation on `transform` fully replaces it rather than combining
  // with it, so the rotation has to live on a separate element from the bounce.
  const bounceClass = salon.isWithinRadius && !isSelected ? "animate-bounce" : "";
  el.innerHTML = `<div class="${bounceClass}"><div style="
    width:${size}px;height:${size}px;
    background:${color};
    border:3px solid #fff;
    border-radius:50% 50% 50% 0;
    transform:rotate(-45deg);
    box-shadow:0 2px 8px rgba(0,0,0,0.3);
    transition:background-color 0.2s, width 0.2s, height 0.2s;
  "></div></div>`;
  return el;
}

// Popup content for a marker — built as real DOM nodes (not an HTML string) so
// the Book Now / View buttons can bind directly to closures instead of
// re-wiring listeners every time Mapbox re-opens the popup.
function salonPopupContent(salon: Salon, handlers: { onBook?: () => void; onViewDetails?: () => void }) {
  const wrap = document.createElement("div");
  wrap.style.cssText = "min-width:190px;font-family:inherit";

  const title = document.createElement("p");
  title.style.cssText = "font-weight:700;margin:0 0 2px;font-size:14px;color:#111";
  title.textContent = salon.name;
  wrap.appendChild(title);

  const address = document.createElement("p");
  address.style.cssText = "font-size:12px;color:#666;margin:0 0 6px";
  address.textContent = salon.address ?? "";
  wrap.appendChild(address);

  const status = document.createElement("span");
  status.style.cssText = `font-size:11px;font-weight:600;color:${salon.isOpenNow ? "#16a34a" : "#dc2626"}`;
  status.textContent = salon.isOpenNow ? "● Open Now" : "● Busy";
  wrap.appendChild(status);

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:6px;margin-top:8px";

  const bookBtn = document.createElement("button");
  bookBtn.type = "button";
  bookBtn.textContent = "Book Now";
  bookBtn.style.cssText =
    "flex:1;background:#D66E7C;color:#fff;font-size:12px;font-weight:600;border:none;border-radius:8px;padding:6px 8px;cursor:pointer";
  bookBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handlers.onBook?.();
  });
  actions.appendChild(bookBtn);

  const viewBtn = document.createElement("button");
  viewBtn.type = "button";
  viewBtn.textContent = "View";
  viewBtn.style.cssText =
    "border:1px solid #DB96A7;color:#803349;background:#fff;font-size:12px;font-weight:600;border-radius:8px;padding:6px 8px;cursor:pointer";
  viewBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    handlers.onViewDetails?.();
  });
  actions.appendChild(viewBtn);

  wrap.appendChild(actions);
  return wrap;
}

/** (Re-)adds the search-radius circle source/layers to `map`. Needed both
 *  right after the map first loads and again after every `setStyle()` call
 *  (switching styles wipes every custom source/layer, markers aside). */
function addRadiusLayers(map: any, center: [number, number], radiusKm: number) {
  map.addSource(RADIUS_SOURCE, { type: "geojson", data: circlePolygon([center[1], center[0]], radiusKm) });
  map.addLayer({
    id: RADIUS_LAYER_FILL,
    type: "fill",
    source: RADIUS_SOURCE,
    paint: { "fill-color": "#C2185B", "fill-opacity": 0.08 },
  });
  map.addLayer({
    id: RADIUS_LAYER_LINE,
    type: "line",
    source: RADIUS_SOURCE,
    paint: { "line-color": "#C2185B", "line-width": 2, "line-dasharray": [2, 1.5] },
  });
}

function userMarkerEl() {
  const el = document.createElement("div");
  el.style.width = "22px";
  el.style.height = "22px";
  el.style.position = "relative";
  el.innerHTML = `
    <div style="position:absolute;inset:0;border-radius:50%;background:rgba(194,24,91,0.25);animation:pulse-ring 1.6s ease-out infinite;"></div>
    <div style="position:absolute;top:5px;left:5px;width:12px;height:12px;border-radius:50%;background:#C2185B;border:2.5px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,0.4);"></div>
  `;
  return el;
}

export function MapView({
  center,
  radiusKm,
  salons,
  selectedSalonId,
  onSalonClick,
  onMapClick,
  language = "local",
  mapStyle = "streets",
  routeGeometry,
  onBookSalon,
  onViewDetails,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const userMarkerRef = useRef<any>(null);
  const loadedRef = useRef(false);
  // Below lg, the small anchored popup gets skipped in favour of the
  // mobile bottom sheet the page renders for the selected salon instead.
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // ── Initialize the map once ──────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || !isMapboxConfigured) return;
    if (mapRef.current) return;

    let cancelled = false;

    loadMapboxGl().then((mb) => {
      if (cancelled || !containerRef.current) return;

      const map = new mb.Map({
        container: containerRef.current,
        style: MAPBOX_STYLE,
        center: [center[1], center[0]],
        zoom: 12,
        attributionControl: false,
      });
      map.addControl(new mb.NavigationControl({ showCompass: false }), "bottom-right");
      map.addControl(new mb.AttributionControl({ compact: true }));

      if (onMapClick) {
        map.on("click", (e: any) => onMapClick({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
      }

      map.on("load", () => {
        loadedRef.current = true;
        addRadiusLayers(map, center, radiusKm);
        try {
          map.setLanguage?.(language === "en" ? "en" : "auto");
        } catch {
          // Older style without language support — labels just stay default.
        }
      });

      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      try {
        mapRef.current?.remove();
      } catch {
        // Mapbox can throw here if React already detached the container node first
      }
      mapRef.current = null;
      loadedRef.current = false;
      markersRef.current = [];
      userMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch label language
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    try {
      map.setLanguage?.(language === "en" ? "en" : "auto");
    } catch {
      // Ignore if unsupported by the current style
    }
  }, [language]);

  // "Layers" toggle — swap the base style (streets/satellite). Skipped on
  // the very first render: the map is already created with the right style
  // then, and mapStyle hasn't actually changed yet, so there'd be nothing to
  // do beyond an unnecessary reload. setStyle() wipes every custom
  // source/layer (radius circle, route line) — markers survive since they're
  // plain DOM overlays, not part of the style — so both get rebuilt once the
  // new style finishes loading.
  const isFirstStyleRender = useRef(true);
  useEffect(() => {
    if (isFirstStyleRender.current) {
      isFirstStyleRender.current = false;
      return;
    }
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    map.setStyle(mapStyle === "satellite" ? MAPBOX_STYLE_SATELLITE : MAPBOX_STYLE);
    map.once("style.load", () => {
      addRadiusLayers(map, center, radiusKm);
      if (routeGeometry) {
        const data = { type: "Feature" as const, properties: {}, geometry: routeGeometry };
        map.addSource(ROUTE_SOURCE, { type: "geojson", data });
        map.addLayer({
          id: ROUTE_LAYER,
          type: "line",
          source: ROUTE_SOURCE,
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#2563eb", "line-width": 4, "line-opacity": 0.85 },
        });
      }
      try {
        map.setLanguage?.(language === "en" ? "en" : "auto");
      } catch {
        // Ignore if unsupported by the new style
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapStyle]);

  // User-location marker, re-plotted whenever the center changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;

    loadMapboxGl().then((mb) => {
      if (cancelled || mapRef.current !== map) return;
      if (userMarkerRef.current) {
        userMarkerRef.current.setLngLat([center[1], center[0]]);
      } else {
        userMarkerRef.current = new mb.Marker({ element: userMarkerEl() })
          .setLngLat([center[1], center[0]])
          .addTo(map);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [center[0], center[1]]);

  // Radius circle + fit bounds to it, redrawn on every center/radius change.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    function update() {
      const src = map.getSource(RADIUS_SOURCE);
      const feature = circlePolygon([center[1], center[0]], radiusKm);
      if (src) src.setData(feature);

      const lngs = feature.geometry.coordinates[0].map((c: number[]) => c[0]);
      const lats = feature.geometry.coordinates[0].map((c: number[]) => c[1]);
      map.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: 48, maxZoom: 14, animate: true }
      );
    }

    if (loadedRef.current) update();
    else map.once("load", update);
  }, [center[0], center[1], radiusKm]);

  // Road route from a "Get Route" result — drawn on top when present, removed when cleared.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    function update() {
      const existing = map.getSource(ROUTE_SOURCE);
      if (!routeGeometry) {
        if (existing) {
          if (map.getLayer(ROUTE_LAYER)) map.removeLayer(ROUTE_LAYER);
          map.removeSource(ROUTE_SOURCE);
        }
        return;
      }
      const data = { type: "Feature" as const, properties: {}, geometry: routeGeometry };
      if (existing) {
        existing.setData(data);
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
      const lngs = routeGeometry.coordinates.map((c) => c[0]);
      const lats = routeGeometry.coordinates.map((c) => c[1]);
      map.fitBounds(
        [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ],
        { padding: 56, maxZoom: 16, animate: true }
      );
    }

    if (loadedRef.current) update();
    else map.once("load", update);
  }, [routeGeometry]);

  // Salon markers, updated whenever the salon list or selection changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;

    loadMapboxGl().then((mb) => {
      if (cancelled || mapRef.current !== map) return;

      markersRef.current.forEach((m) => {
        try {
          m.remove();
        } catch {
          // Already removed as part of map teardown
        }
      });
      markersRef.current = [];

      salons.forEach((salon) => {
        if (!salon.lat || !salon.lng) return;
        const isSelected = salon.id === selectedSalonId;
        const el = salonMarkerEl(salon, isSelected);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onSalonClick(salon);
        });

        const marker = new mb.Marker({ element: el, anchor: "bottom" })
          .setLngLat([salon.lng, salon.lat])
          .addTo(map);

        // Desktop: small anchored popup right at the pin. Mobile: skipped —
        // the page shows a bottom sheet for the selected salon instead.
        if (isDesktop) {
          const popup = new mb.Popup({ offset: 20, closeButton: true }).setDOMContent(
            salonPopupContent(salon, {
              onBook: () => onBookSalon?.(salon),
              onViewDetails: () => onViewDetails?.(salon),
            })
          );
          marker.setPopup(popup);
        }

        markersRef.current.push(marker);
      });
    });

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salons, selectedSalonId, isDesktop]);

  if (!isMapboxConfigured) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gray-100 px-6 text-center">
        <p className="text-sm font-semibold text-gray-600">Map unavailable right now.</p>
        <p className="text-xs text-gray-400">The parlour list below still works — Mapbox just isn&apos;t configured.</p>
      </div>
    );
  }

  return <div ref={containerRef} className="h-full w-full" />;
}
