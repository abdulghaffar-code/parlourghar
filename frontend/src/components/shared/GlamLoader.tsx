"use client";
import { useRouteLoadingStore } from "@/store/routeLoadingStore";

export function GlamLoader() {
  const loading = useRouteLoadingStore((s) => s.loading);
  if (!loading) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 bg-[#FBF4F1]/90 backdrop-blur-sm"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {/* Spinning gradient ring - rose gold palette */}
        <div
          className="absolute inset-0 animate-spin rounded-full"
          style={{
            background:
              "conic-gradient(from 0deg, #B8536B, #F6D6DB, #E8A5AE, transparent 300deg)",
            WebkitMask:
              "radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 6px))",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 6px))",
          }}
        />
      </div>

      <p className="glam-shimmer text-lg font-extrabold tracking-wide">
        Getting you glam-ready&hellip;
      </p>
    </div>
  );
}
