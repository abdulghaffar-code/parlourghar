

export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1E20]/30 backdrop-blur-sm transition-opacity">
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-white/90 p-8 shadow-2xl border border-[#F6D6DB]/30 backdrop-blur-md">
        {/* Spinner Ring with rose gold gradient */}
        <div className="relative flex items-center justify-center">
          <div
            className="h-12 w-12 animate-spin rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, #B8536B, #F6D6DB, #E8A5AE, transparent 300deg)",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px))",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px))",
            }}
          />
          <div className="absolute h-4 w-4 rounded-full bg-[#B8536B]/20 animate-ping" />
        </div>

        {/* Loading Text */}
        <div className="flex flex-col items-center gap-1">
          <span
            className="bg-gradient-to-r from-[#B8536B] via-[#E8A5AE] to-[#B8536B] bg-clip-text text-sm font-bold tracking-wide text-transparent bg-[length:200%_auto] animate-shimmer"
          >
            Loading content...
          </span>
          <span className="text-xs text-[#2B1E20]/50">
            Please wait a moment
          </span>
        </div>
      </div>
    </div>
  );
}
