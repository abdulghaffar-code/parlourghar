"use client";
import { useEffect, useRef } from "react";
import { Navigation } from "lucide-react";
import "leaflet/dist/leaflet.css";
import type { Salon } from "@/types";

interface SalonLocationMapProps {
  salon: Salon;
}

/**
 * Static, non-interactive pin preview of where the salon actually is —
 * same "frozen" Leaflet setup LocationPicker uses for its mini-map preview
 * (no drag/scroll/zoom controls; it's a locator, not a search map), plus a
 * "Get Directions" link out to Google Maps for real navigation.
 */
export function SalonLocationMap({ salon }: SalonLocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const hasCoords = Boolean(salon.lat && salon.lng);

  useEffect(() => {
    if (!hasCoords || !containerRef.current) return;
    if ((containerRef.current as any)._leaflet_id) return;

    let cancelled = false;
    const coords: [number, number] = [salon.lat, salon.lng];

    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current) return;

      // @ts-ignore
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current, {
        center: coords,
        zoom: 15,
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

      L.marker(coords).addTo(map);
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
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salon.lat, salon.lng, hasCoords]);

  return (
    <section>
      <h2 className="text-xl font-bold text-gray-900">Location</h2>
      <p className="mt-1 text-sm text-gray-600">{salon.address || `${salon.area}, Karachi`}</p>

      {hasCoords ? (
        <div className="relative mt-3 overflow-hidden rounded-2xl border border-gray-200">
          <div ref={containerRef} className="h-56 w-full" />
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${salon.lat},${salon.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-purple-700 shadow-md ring-1 ring-black/5 hover:bg-brand-purple-50"
          >
            <Navigation className="h-3.5 w-3.5" />
            Get Directions
          </a>
        </div>
      ) : (
        <p className="mt-3 text-sm text-gray-400">Map location not available yet.</p>
      )}
    </section>
  );
}
