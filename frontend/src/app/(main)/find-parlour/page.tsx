"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Heart, MapPin, Star, Navigation, ArrowRight } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { useSalons, useSalonServices } from "@/hooks/useSalons";
import { useFavorites, useAddFavorite, useRemoveFavorite } from "@/hooks/useFavorites";
import { useAuthStore } from "@/store/authStore";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { salonCoverImage } from "@/lib/salon-images";
import { MOCK_SALONS } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import type { Salon, SalonFilters, Service } from "@/types";

function ParlourCard({ salon, onBookNow }: { salon: Salon; onBookNow: (salon: Salon) => void }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();
  const { data: favorites } = useFavorites();
  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();

  const favorite = favorites?.find((f) => f.salon?.id === salon.id);
  const isFavorite = Boolean(favorite);

  function toggleFavorite(e: React.MouseEvent) {
    e.stopPropagation();
    requireAuth(() => {
      if (favorite) removeFavorite.mutate(favorite.id);
      else addFavorite.mutate({ salonId: salon.id });
    });
  }

  function handleBookNow() {
    requireAuth(() => onBookNow(salon));
  }

  function handleViewParlour(e: React.MouseEvent) {
    if (!isAuthenticated) {
      e.preventDefault();
      requireAuth(() => router.push(`/salon/${salon.slug}`));
    }
  }

  return (
    <>
      <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition-shadow hover:shadow-md">
        {/* Cover + favorite */}
        <div className="relative h-44 w-full shrink-0">
          <Image
            src={salonCoverImage(salon)}
            alt={salon.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover"
          />
          <button
            onClick={toggleFavorite}
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-md transition-transform hover:scale-105"
          >
            <Heart
              className={cn(
                "h-4 w-4 transition-colors",
                isFavorite ? "fill-red-500 text-red-500" : "text-gray-400"
              )}
            />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-lg font-bold leading-tight text-brand-purple-700">
              {salon.name}
            </h3>
            <span className="flex shrink-0 items-center gap-1 rounded-lg bg-brand-purple-50 px-2 py-1 text-xs font-semibold text-gray-700">
              <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
              {salon.rating}
            </span>
          </div>

          <p className="mt-1.5 flex items-center gap-1 text-sm text-gray-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {salon.area}, Karachi
          </p>

          {salon.distanceKm !== undefined && (
            <p className="mt-2 flex items-center gap-1 text-xs font-medium text-brand-magenta-500">
              <Navigation className="h-3.5 w-3.5 shrink-0" />
              {salon.distanceKm.toFixed(1)} km away
              {salon.isExpandedRadius && " — expanded radius match"}
            </p>
          )}

          {salon.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {salon.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-brand-purple-50 px-3 py-1 text-[11px] font-medium text-brand-purple-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Actions pinned to the bottom so cards line up */}
          <div className="mt-auto space-y-2 pt-4">
            <button
              onClick={handleBookNow}
              className="block w-full rounded-xl bg-gradient-to-r from-[#B76E79] to-[#E88292] py-2.5 text-center text-sm font-semibold text-white shadow-md shadow-[#B76E79]/15 transition-all hover:from-[#A05A65] hover:to-[#B76E79]"
            >
              Book Now
            </button>
            <Link
              href={`/salon/${salon.slug}`}
              onClick={handleViewParlour}
              className="block w-full rounded-xl border border-[#B76E79]/30 bg-white py-2.5 text-center text-sm font-semibold text-[#B76E79] transition-all hover:bg-[#B76E79]/5"
            >
              View Parlour
            </Link>
          </div>
        </div>
      </div>

      <LoginPromptModal
        open={showLoginModal}
        onClose={closeLoginModal}
        redirectTo="/find-parlour"
      />
    </>
  );
}

function FindParlourContent() {
  const searchParams = useSearchParams();
  const initialArea = searchParams.get("area") ?? "";
  const initialService = searchParams.get("service") ?? "";

  const [filters] = useState<SalonFilters>({
    area: initialArea,
    service: initialService,
  });
  const [bookingSalon, setBookingSalon] = useState<Salon | null>(null);

  const { data, isLoading, isError } = useSalons(filters);
  const salons = data?.data ?? (isError ? MOCK_SALONS : null);

  // Real service menu for the parlour being booked, from GET /salons/:id/services
  const {
    data: bookingServicesData,
    isLoading: isServicesLoading,
  } = useSalonServices(bookingSalon?.id ?? "");
  const bookingServices: Service[] = bookingServicesData ?? [];

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Heading */}
        <h1 className="text-4xl font-extrabold tracking-tight text-brand-purple-700 sm:text-5xl">
          Premium Parlours Near You
        </h1>
        <p className="mt-3 max-w-2xl text-base text-gray-600">
          Discover and book the most exclusive beauty services. Handpicked luxury
          parlours dedicated to your self-care journey.
        </p>

        <div className="mt-10">
          {isLoading ? (
            <LoadingSpinner className="py-24" label="Finding parlours near you…" />
          ) : !salons || salons.length === 0 ? (
            <EmptyState
              title="No parlours found"
              description="Try expanding your search area to see more premium parlours."
            />
          ) : (
            <>
              <div className="mb-5 flex items-end justify-between gap-4">
                <h2 className="text-lg font-bold text-brand-purple-700">
                  All Parlours{" "}
                  <span className="text-brand-magenta-500">({salons.length})</span>
                </h2>
                <Link
                  href="/map"
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-purple-700 hover:underline"
                >
                  View on Map
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {salons.map((salon) => (
                  <ParlourCard key={salon.id} salon={salon} onBookNow={setBookingSalon} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3-step booking flow */}
      {bookingSalon && (
        <BookingWizard
          open={Boolean(bookingSalon)}
          onClose={() => setBookingSalon(null)}
          salon={bookingSalon}
          services={bookingServices}
          servicesLoading={isServicesLoading}
        />
      )}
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
