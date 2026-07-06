"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { StylistAvatar } from "@/components/favorites/StylistAvatar";
import { SavedSalonCard } from "@/components/favorites/SavedSalonCard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { useFavorites, useRemoveFavorite } from "@/hooks/useFavorites";
import { useAuthStore } from "@/store/authStore";
import { MOCK_FAVORITES } from "@/lib/mock-data";
import { authWebUrl } from "@/lib/auth-redirect";

const MOCK_STYLISTS = [
  { id: "st1", salonId: "4", name: "Sana K.", title: "Senior Consultant", salonName: "Zara's Signature", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80" },
  { id: "st2", salonId: "2", name: "Maria J.", title: "Hair Artist", salonName: "The Glamour Lounge", avatarUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=100&q=80" },
  { id: "st3", salonId: "5", name: "Ahmed Ali", title: "Barber", salonName: "Tone & Texture", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80" },
  { id: "st4", salonId: "6", name: "Dua Q.", title: "Esthetician", salonName: "Dermis Spa", avatarUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&q=80" },
  { id: "st5", salonId: "7", name: "Fatima Z.", title: "Nail Artist", salonName: "Nail Couture", avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80" },
];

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
        <a
          href={authWebUrl("/login", "/favorites")}
          className="rounded-xl bg-brand-magenta-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
        >
          Sign In
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Favorites</h1>
          <p className="mt-1 text-sm text-gray-500">
            Quickly rebook your preferred stylists and salons in Karachi.
          </p>
        </div>

        {isLoading ? (
          <LoadingSpinner label="Loading your favorites…" />
        ) : (
          <>
            {/* Favorite Stylists */}
            <section className="mb-10">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Favorite Stylists</h2>
                <button className="text-sm font-semibold text-brand-purple-600 hover:underline">
                  View All ›
                </button>
              </div>
              <div className="flex gap-6 overflow-x-auto pb-2">
                {MOCK_STYLISTS.map((s) => (
                  <StylistAvatar
                    key={s.id}
                    stylist={s}
                    salonName={s.salonName}
                  />
                ))}
              </div>
            </section>

            {/* Saved Salons */}
            <section className="mb-10">
              <h2 className="mb-5 text-lg font-bold text-gray-900">Saved Salons</h2>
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
