interface Location { area: string; count: number; maxCount: number }

export function TopLocationsCard({ locations }: { locations: Location[] }) {
  return (
    <div className="rounded-2xl border bg-white p-6">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Top Active Karachi Locations</h3>
      <div className="space-y-3">
        {locations.map((loc, i) => {
          const pct = Math.round((loc.count / (loc.maxCount || 1)) * 100);
          return (
            <div key={loc.area}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-gray-700">{loc.area}</span>
                <span className="text-gray-400">{loc.count} salons</span>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-100">
                <div
                  className="h-2 rounded-full"
                  style={{
                    width: `${pct}%`,
                    background: i === 0 ? "#7c3aed" : i === 1 ? "#c2185b" : i === 2 ? "#f59e0b" : "#6b7280",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
