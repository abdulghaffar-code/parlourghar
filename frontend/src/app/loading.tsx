export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C2C2C]/30 backdrop-blur-sm transition-opacity">
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-white/90 p-8 shadow-2xl border border-[#F4E1D2]/30 backdrop-blur-md">
        {/* Spinner Ring with rose gold gradient */}
        <div className="relative flex items-center justify-center">
          <div
            className="h-12 w-12 animate-spin rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, #B76E79, #F4E1D2, #E88292, transparent 300deg)",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px))",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px))",
            }}
          />
          <div className="absolute h-4 w-4 rounded-full bg-[#B76E79]/20 animate-ping" />
        </div>

        {/* Loading Text */}
        <div className="flex flex-col items-center gap-1">
          <span
            className="bg-gradient-to-r from-[#B76E79] via-[#E88292] to-[#B76E79] bg-clip-text text-sm font-bold tracking-wide text-transparent bg-[length:200%_auto] animate-shimmer"
          >
            Loading content...
          </span>
          <span className="text-xs text-[#2C2C2C]/50">
            Please wait a moment
          </span>
        </div>
      </div>
    </div>
  );
}
