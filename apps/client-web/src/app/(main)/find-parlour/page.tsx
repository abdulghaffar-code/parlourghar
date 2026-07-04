"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { SalonCard } from "@/components/salon/SalonCard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { RegistrationGateModal } from "@/components/shared/RegistrationGateModal";
import { useSalons } from "@/hooks/useSalons";
import { MOCK_SALONS, KARACHI_AREAS } from "@/lib/mock-data";
import type { SalonFilters } from "@/types";

function FindParlourContent() {
  const searchParams = useSearchParams();
  const initialArea = searchParams.get("area") ?? "";
  const initialService = searchParams.get("service") ?? "";

  const [filters, setFilters] = useState<SalonFilters>({
    area: initialArea,
    service: initialService,
    openNow: false,
    hasBackupGenerator: false,
    femaleOnly: false,
    hasParking: false,
    minPrice: 500,
    maxPrice: 15000,
  });

  const { data, isLoading, isError } = useSalons(filters);
  const salons = data?.data ?? (isError ? MOCK_SALONS : null);
  const hasExpandedRadius = MOCK_SALONS.some((s) => s.isExpandedRadius);

  function applyFilters() {
    // filters state already drives the query reactively
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Expanded radius notice */}
      {hasExpandedRadius && (
        <div className="border-b border-yellow-200 bg-yellow-50 px-4 py-3">
          <div className="mx-auto flex max-w-7xl items-center gap-2 text-sm text-yellow-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-yellow-600" />
            <span>
              Notice: No partner parlours found within 5km of{" "}
              {filters.area || "your area"}. Automatically expanded search radius
              to 15km to show closest matches.
            </span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* ── Filters sidebar ── */}
          <aside className="w-full shrink-0 lg:w-72">
            <div className="sticky top-24 rounded-2xl bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-brand-purple-500" />
                <h2 className="font-semibold text-gray-900">Filters</h2>
              </div>
              <p className="mb-5 text-xs text-muted-foreground">Narrow your search</p>

              {/* Area */}
              <div className="mb-5">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Area
                </label>
                <select
                  value={filters.area ?? ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, area: e.target.value }))
                  }
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
                >
                  <option value="">All Areas</option>
                  {KARACHI_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              {/* Preferences */}
              <div className="mb-5">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Preferences
                </p>
                <div className="space-y-3">
                  {[
                    { key: "openNow" as const, label: "Open Now" },
                    { key: "hasBackupGenerator" as const, label: "Has Backup Generator" },
                    { key: "femaleOnly" as const, label: "Female-only Staff" },
                    { key: "hasParking" as const, label: "Parking Spot Available" },
                  ].map(({ key, label }) => (
                    <label key={key} className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={!!filters[key]}
                        onChange={(e) =>
                          setFilters((f) => ({ ...f, [key]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-gray-300 text-brand-purple-600 focus:ring-brand-purple-500"
                      />
                      <span className="text-sm text-gray-700">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Budget */}
              <div className="mb-5 border-t pt-5">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Budget (PKR)
                </p>
                <input
                  type="range"
                  min={500}
                  max={15000}
                  step={500}
                  value={filters.maxPrice ?? 15000}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, maxPrice: Number(e.target.value) }))
                  }
                  className="w-full accent-brand-purple-600"
                />
                <div className="mt-1 flex justify-between text-xs text-gray-500">
                  <span>500</span>
                  <span>{(filters.maxPrice ?? 15000).toLocaleString()}</span>
                </div>
              </div>

              <button
                onClick={applyFilters}
                className="w-full rounded-xl bg-brand-purple-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-700"
              >
                Apply Filters
              </button>
            </div>
          </aside>

          {/* ── Results ── */}
          <div className="flex-1">
            {isLoading ? (
              <LoadingSpinner className="py-24" label="Finding parlours near you…" />
            ) : salons && salons.length > 0 ? (
              <div className="space-y-4">
                {salons.map((salon) => (
                  <SalonCard key={salon.id} salon={salon} variant="list" />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No parlours found"
                description="Try adjusting your filters or expanding your search area."
              />
            )}
          </div>
        </div>
      </div>

      <RegistrationGateModal />
    </div>
  );
}

export default function FindParlourPage() {
  return (
    <Suspense fallback={<LoadingSpinner className="py-24" label="Loading…" />}>
      <FindParlourContent />
    </Suspense>
  );
}
