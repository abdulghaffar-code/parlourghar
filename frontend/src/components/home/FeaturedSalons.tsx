"use client";
import Link from "next/link";
import { SalonCard } from "@/components/salon/SalonCard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useFeaturedSalons } from "@/hooks/useSalons";
import { MOCK_SALONS } from "@/lib/mock-data";

export function FeaturedSalons() {
  const { data: salons, isLoading, isError } = useFeaturedSalons();

  const displaySalons = salons ?? (isError ? MOCK_SALONS.slice(0, 3) : null);

  return (
    <section className="bg-gray-50 py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-brand-purple-600">
            Featured Partner Salons in Karachi
          </h2>
          <Link
            href="/find-parlour"
            className="text-sm font-semibold text-brand-magenta-500 hover:underline"
          >
            View All Registered Salons
          </Link>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <LoadingSpinner className="py-16" label="Loading salons…" />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {displaySalons?.map((salon) => (
                <SalonCard key={salon.id} salon={salon} variant="grid" />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
