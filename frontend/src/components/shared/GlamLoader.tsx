"use client";
import { useRouteLoadingStore } from "@/store/routeLoadingStore";

export function GlamLoader() {
  const loading = useRouteLoadingStore((s) => s.loading);
  if (!loading) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 bg-[#FAF7F2]/90 backdrop-blur-sm"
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
              "conic-gradient(from 0deg, #B76E79, #F4E1D2, #E88292, transparent 300deg)",
            WebkitMask:
              "radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 6px))",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 6px))",
          }}
        />
        <span className="glam-float text-4xl">💄</span>
        <span className="absolute -right-1 -top-1 animate-ping text-lg">✨</span>
        <span className="absolute -bottom-1 -left-1 text-lg opacity-80">✨</span>
      </div>

      <p className="glam-shimmer text-lg font-extrabold tracking-wide">
        Getting you glam-ready&hellip;
      </p>
    </div>
  );
}
