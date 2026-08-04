"use client";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import { SavedSalonCard } from "@/components/favorites/SavedSalonCard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { useFavorites, useRemoveFavorite } from "@/hooks/useFavorites";
import { useAuthStore } from "@/store/authStore";
import { MOCK_FAVORITES } from "@/lib/mock-data";

export default function FavoritesPage() {
  const { isAuthenticated } = useAuthStore();
  const { data: favorites, isLoading, isError } = useFavorites();
  const { mutate: removeFavorite } = useRemoveFavorite();

  const displayFavorites = favorites ?? (isError ? MOCK_FAVORITES : null);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <Heart className="h-12 w-12 text-brand-magenta-300" />
        <h2 className="text-xl font-bold text-gray-900">Sign in to view your favorites</h2>
        <Link
          href="/login?redirect_to=%2Ffavorites"
          className="rounded-xl bg-brand-magenta-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Favorites</h1>
          <p className="mt-1 text-sm text-gray-500">
            Quickly rebook your preferred salons in Karachi.
          </p>
        </div>

        {isLoading ? (
          <LoadingSpinner label="Loading your favorites…" />
        ) : (
          <>
            {/* Saved Salons */}
            <section className="mb-10">
              <div className="mb-5 flex items-center justify-end">
                <Link
                  href="/find-parlour"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-magenta-500 hover:underline"
                >
                  View All Parlours
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {displayFavorites && displayFavorites.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {displayFavorites.map((fav) => (
                    <SavedSalonCard
                      key={fav.id}
                      favorite={fav}
                      onRemove={() => removeFavorite(fav.id)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Heart}
                  title="No saved salons"
                  description="Browse salons and tap the heart icon to save them here."
                />
              )}
            </section>

            {/* Explore CTA */}
            <div className="rounded-2xl bg-brand-purple-600 px-8 py-10">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-xl font-bold text-white">
                    Want to try something new?
                  </h3>
                  <p className="mt-1 text-sm text-white/75">
                    Explore top-rated salons in other areas of Karachi based on your
                    preferences.
                  </p>
                </div>
                <Link
                  href="/find-parlour"
                  className="shrink-0 rounded-xl border border-white/40 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  Explore More Salons
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
