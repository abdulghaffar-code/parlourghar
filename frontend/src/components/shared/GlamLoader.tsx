"use client";
import { useRouteLoadingStore } from "@/store/routeLoadingStore";

/**
 * Full-screen "getting glam ready" loader shown during page transitions and
 * long waits — a spinning ring, a floating lipstick, and sparkles, themed to
 * match ParlourGhar's purple/magenta brand. Reads its own visibility from
 * routeLoadingStore, so mounting it once anywhere is enough.
 */
export function GlamLoader() {
  const loading = useRouteLoadingStore((s) => s.loading);
  if (!loading) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 bg-white/90 backdrop-blur-sm"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {/* Spinning gradient ring */}
        <div
          className="absolute inset-0 animate-spin rounded-full"
          style={{
            background:
              "conic-gradient(from 0deg, #7C3AED, #E91E8C, #C2185B, transparent 300deg)",
            WebkitMask:
              "radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 6px))",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 6px))",
          }}
        />
        {/* Floating lipstick emoji at the center */}
        <span className="glam-float text-4xl">💄</span>

        {/* Sparkles */}
        <span className="absolute -right-1 -top-1 animate-ping text-lg">✨</span>
        <span className="absolute -bottom-1 -left-1 text-lg opacity-80">✨</span>
      </div>

      <p className="glam-shimmer text-lg font-extrabold tracking-wide">
        Getting you glam-ready…
      </p>
    </div>
  );
}
