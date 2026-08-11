"use client";
import { Sparkles } from "lucide-react";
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
        <Sparkles className="glam-float h-9 w-9 text-[#B8536B]" />
        <Sparkles className="absolute -right-1 -top-1 h-4 w-4 animate-ping text-[#E8A5AE]" />
        <Sparkles className="absolute -bottom-1 -left-1 h-4 w-4 text-[#E8A5AE] opacity-80" />
      </div>

      <p className="glam-shimmer text-lg font-extrabold tracking-wide">
        Getting you glam-ready&hellip;
      </p>
    </div>
  );
}
