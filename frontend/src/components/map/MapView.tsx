"use client";
import { useEffect, useRef } from "react";
import type { Salon } from "@/types";

export type MapLanguage = "en" | "local";

// Wikimedia's "osm-intl" style prefers international / English place names
const TILE_URLS: Record<MapLanguage, string> = {
  en: "https://maps.wikimedia.org/osm-intl/{z}/{x}/{y}.png",
  // Standard OpenStreetMap style renders labels in the local language (e.g. Urdu for Karachi)
  local: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
};

const TILE_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

interface MapViewProps {
  center: [number, number];
  radiusKm: number;
  salons: Salon[];
  selectedSalonId: string | null;
  onSalonClick: (salon: Salon) => void;
  /** Fired when the user clicks/taps the map to drop a custom location pin. */
  onMapClick?: (latlng: { lat: number; lng: number }) => void;
  language?: MapLanguage;
}

export function MapView({
  center,
  radiusKm,
  salons,
  selectedSalonId,
  onSalonClick,
  onMapClick,
  language = "local",
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const circleRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) return; // already initialized

    let cancelled = false;

    // Dynamic import to avoid SSR issues
    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current) return;
      // Guard against Strict Mode double-invoke / HMR re-init on the same node
      if ((containerRef.current as any)._leaflet_id) return;

      // Fix default icon paths
      // @ts-ignore
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current, {
        center,
        zoom: 12,
        zoomControl: false,
      });

      tileLayerRef.current = L.tileLayer(TILE_URLS[language], {
        attribution: TILE_ATTRIBUTION,
        maxZoom: 19,
      }).addTo(map);

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Click on the map → drop a custom user location (reverse-geocoded by the parent).
      if (onMapClick) {
        map.on("click", (e: any) => {
          onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
        });
      }

      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      try {
        mapRef.current?.remove();
      } catch {
        // Leaflet can throw here if React already detached the container node first
      }
      mapRef.current = null;
      tileLayerRef.current = null;
      markersRef.current = [];
      circleRef.current = null;
      userMarkerRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch tile labels between English and local language
  useEffect(() => {
    try {
      tileLayerRef.current?.setUrl(TILE_URLS[language]);
    } catch {
      // Ignore if the layer/map was torn down concurrently
    }
  }, [language]);

  // User-location marker: a distinct pulsing dot at the current/chosen center,
  // re-plotted whenever the center changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || mapRef.current !== map) return;

      if (userMarkerRef.current) {
        try {
          userMarkerRef.current.remove();
        } catch {
          // Already removed as part of map teardown
        }
      }

      const icon = L.divIcon({
        className: "",
        html: `<div style="
          position:relative;width:22px;height:22px;
        ">
          <div style="
            position:absolute;inset:0;border-radius:50%;
            background:rgba(194,24,91,0.25);
            animation:pulse-ring 1.6s ease-out infinite;
          "></div>
          <div style="
            position:absolute;top:5px;left:5px;width:12px;height:12px;border-radius:50%;
            background:#C2185B;border:2.5px solid #fff;
            box-shadow:0 1px 6px rgba(0,0,0,0.4);
          "></div>
        </div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      userMarkerRef.current = L.marker(center, { icon, zIndexOffset: 1000 }).addTo(map);
    });

    return () => {
      cancelled = true;
    };
  }, [center[0], center[1]]);

  // Radius circle + fit the map to the circle bounds so the visible range
  // accurately reflects the chosen search radius. Redrawn on every change.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || mapRef.current !== map) return;

      if (circleRef.current) {
        try {
          circleRef.current.remove();
        } catch {
          // Already removed as part of map teardown
        }
      }

      // L.circle radius is in METRES — multiply km by 1000 for an accurate circle.
      const circle = L.circle(center, {
        radius: radiusKm * 1000,
        color: "#C2185B",
        fillColor: "#C2185B",
        fillOpacity: 0.08,
        weight: 2,
        dashArray: "6 4",
      }).addTo(map);
      circleRef.current = circle;

      // Fit the view to the circle itself so the range ring is fully visible
      // and matches the actual distance — not just to whatever markers exist.
      const bounds = circle.getBounds();
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: true });
    });

    return () => {
      cancelled = true;
    };
  }, [center[0], center[1], radiusKm]);

  // Update salon markers when salons change (no map re-zoom here)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || mapRef.current !== map) return;

      // Remove old markers
      markersRef.current.forEach((m) => {
        try {
          m.remove();
        } catch {
          // Already removed as part of map teardown
        }
      });
      markersRef.current = [];

      salons.forEach((salon) => {
        const isSelected = salon.id === selectedSalonId;
        const color = salon.isOpenNow ? "#C2185B" : "#9CA3AF";
        const size = isSelected ? 36 : 28;

        const icon = L.divIcon({
          className: "",
          html: `<div style="
            width:${size}px;height:${size}px;
            background:${color};
            border:3px solid #fff;
            border-radius:50% 50% 50% 0;
            transform:rotate(-45deg);
            box-shadow:0 2px 8px rgba(0,0,0,0.3);
            transition:all 0.2s;
          "></div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size],
        });

        const marker = L.marker([salon.lat, salon.lng], { icon })
          .addTo(map)
          .bindPopup(`
            <div style="min-width:160px;font-family:system-ui">
              <p style="font-weight:700;margin:0 0 4px">${salon.name}</p>
              <p style="font-size:12px;color:#666;margin:0 0 4px">${salon.address}</p>
              <span style="font-size:11px;color:${salon.isOpenNow ? "#16a34a" : "#dc2626"}">
                ${salon.isOpenNow ? "● Open Now" : "● Closed"}
              </span>
            </div>
          `);

        marker.on("click", () => onSalonClick(salon));
        markersRef.current.push(marker);
      });
    });

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salons, selectedSalonId]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-css-stylesheet */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      />
      <div ref={containerRef} className="h-full w-full" />
    </>
  );
}
