interface Location { area: string; count: number; maxCount: number }

const RANK_STYLES = [
  { bar: "from-brand-purple-600 to-brand-magenta-500", badge: "bg-gradient-to-br from-brand-purple-600 to-brand-magenta-500 text-white" },
  { bar: "from-brand-magenta-400 to-brand-magenta-300", badge: "bg-brand-magenta-50 text-brand-magenta-600" },
  { bar: "from-brand-purple-300 to-brand-purple-200", badge: "bg-gray-100 text-gray-500" },
];
const RANK_FALLBACK = { bar: "from-gray-200 to-gray-100", badge: "bg-gray-100 text-gray-400" };

export function TopLocationsCard({ locations }: { locations: Location[] }) {
  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
      <h3 className="font-display text-sm font-bold text-gray-900">Top Active Karachi Locations</h3>
      <div className="mt-5 space-y-4">
        {locations.map((loc, i) => {
          const pct = Math.round((loc.count / (loc.maxCount || 1)) * 100);
          const style = RANK_STYLES[i] ?? RANK_FALLBACK;
          return (
            <div key={loc.area} className="flex items-center gap-3">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${style.badge}`}>
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-gray-700">{loc.area}</span>
                  <span className="shrink-0 text-gray-400">{loc.count} salons</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ease-out ${style.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
