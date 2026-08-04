"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Star, Heart, Tag, Gift, ChevronRight } from "lucide-react";
import { ServiceTabs } from "@/components/salon/ServiceTabs";
import { ReviewList } from "@/components/salon/ReviewList";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useSalonBySlug, useSalonServices, useSalonReviews } from "@/hooks/useSalons";
import { useOffers } from "@/hooks/useOffers";
import { useFavorites, useAddFavorite, useRemoveFavorite } from "@/hooks/useFavorites";
import { useBookingStore } from "@/store/bookingStore";
import { useAuthStore } from "@/store/authStore";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { MOCK_SALONS } from "@/lib/mock-data";
import { cn, formatPrice } from "@/lib/utils";
import { salonCoverImage, salonGalleryImages, fallbackImageFor } from "@/lib/salon-images";
import type { Service } from "@/types";

export default function SalonDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data: apiSalon, isLoading } = useSalonBySlug(slug);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();

  const salon = apiSalon ?? MOCK_SALONS.find((s) => s.slug === slug) ?? MOCK_SALONS[3];

  // Real service menu for the salon, from GET /salons/:id/services.
  // Gate on the real API salon id so no request fires while falling back to mock.
  const {
    data: apiServices,
    isLoading: isServicesLoading,
  } = useSalonServices(apiSalon?.id ?? "");
  const services: Service[] = apiServices ?? [];

  // Real client reviews for this salon
  const { data: salonReviews } = useSalonReviews(apiSalon?.id ?? "");
  const reviews = salonReviews ?? [];

  // Offers that belong to this salon
  const { data: allOffers } = useOffers();
  const salonOffers = (allOffers ?? []).filter((o) => o.salonId === salon.id).slice(0, 3);

  // Favorites
  const { data: favorites } = useFavorites();
  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();
  const favorite = favorites?.find((f) => f.salon?.id === salon.id);
  const isFavorite = Boolean(favorite);

  const { items, total, setSalon } = useBookingStore();
  const [wizardOpen, setWizardOpen] = useState(false);

  useEffect(() => {
    setSalon(salon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salon.id, setSalon]);

  function toggleFavorite() {
    requireAuth(() => {
      if (favorite) removeFavorite.mutate(favorite.id);
      else addFavorite.mutate({ salonId: salon.id });
    });
  }

  function handleBook() {
    requireAuth(() => setWizardOpen(true));
  }

  if (isLoading) {
    return <LoadingSpinner className="py-32" label="Loading salon…" />;
  }

  // Uploaded portfolio photos first (from onboarding / the media page), then
  // legacy images, then themed defaults so the gallery never looks empty.
  const galleryList = salonGalleryImages(salon);
  const galleryTwo = galleryList[0] || fallbackImageFor(salon, 1);
  const galleryThree = galleryList[1] || fallbackImageFor(salon, 2);

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* ── Breadcrumb ── */}
        <nav className="flex items-center gap-1 text-xs text-gray-500">
          <Link href="/find-parlour" className="hover:underline">
            Salons
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span>{salon.area}</span>
          <ChevronRight className="h-3 w-3" />
          <span className="font-semibold text-brand-purple-700">{salon.name}</span>
        </nav>

        {/* ── Title row ── */}
        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            {salon.logoUrl && (
              <div className="relative hidden h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 sm:block">
                <Image src={salon.logoUrl} alt={`${salon.name} logo`} fill sizes="64px" className="object-cover" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
                {salon.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple-50 px-3 py-1.5 text-sm font-semibold text-gray-800">
                  <Star className="h-4 w-4 fill-brand-purple-600 text-brand-purple-600" />
                  {salon.rating}
                  <span className="font-normal text-gray-500">
                    ({salon.totalReviews.toLocaleString()} Reviews)
                  </span>
                </span>
                <span className="flex items-center gap-1 text-sm text-gray-600">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {salon.address || `${salon.area}, Karachi`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <button
              onClick={toggleFavorite}
              className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-brand-magenta-500"
            >
              <Heart
                className={cn(
                  "h-5 w-5 transition-colors",
                  isFavorite ? "fill-red-500 text-red-500" : "text-gray-500"
                )}
              />
              {isFavorite ? "Saved" : "Add to Favorite"}
            </button>
            <button
              onClick={handleBook}
              className="rounded-xl bg-brand-purple-600 px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-purple-700"
            >
              Book Now
            </button>
          </div>
        </div>

        {/* ── Gallery ── */}
        <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="relative h-64 overflow-hidden rounded-2xl sm:h-96 lg:col-span-2">
            <Image
              src={salonCoverImage(salon)}
              alt={salon.name}
              fill
              sizes="(max-width: 1024px) 100vw, 66vw"
              className="object-cover"
              priority
            />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <div className="relative h-32 overflow-hidden rounded-2xl sm:h-[186px]">
              <Image
                src={galleryTwo}
                alt={`${salon.name} interior`}
                fill
                sizes="(max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            </div>
            <div className="relative h-32 overflow-hidden rounded-2xl sm:h-[186px]">
              <Image
                src={galleryThree}
                alt={`${salon.name} reception`}
                fill
                sizes="(max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* ── Body ── */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-3">
          {/* ── Left column ── */}
          <div className="space-y-8">
            {/* About */}
            <section>
              <h2 className="text-xl font-bold text-gray-900">About the Salon</h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-600">
                {salon.name} is {salon.area}&apos;s premier destination for luxury grooming
                and holistic beauty treatments. We combine state-of-the-art technology with
                artisanal styling techniques to deliver an unparalleled self-care experience.
              </p>
              {salon.tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {salon.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-brand-purple-50 px-3 py-1 text-xs font-medium text-brand-purple-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* Active Offers — only when this salon actually has offers */}
            {salonOffers.length > 0 && (
              <section className="rounded-2xl bg-brand-purple-50 p-5">
                <h2 className="text-lg font-bold text-brand-purple-700">Active Offers</h2>
                <div className="mt-3 space-y-3">
                  {salonOffers.map((offer, i) => (
                    <div
                      key={offer.id}
                      className="flex items-start gap-3 rounded-xl bg-white p-3 shadow-sm"
                    >
                      {i % 2 === 0 ? (
                        <Tag className="mt-0.5 h-4 w-4 shrink-0 text-brand-purple-600" />
                      ) : (
                        <Gift className="mt-0.5 h-4 w-4 shrink-0 text-brand-purple-600" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900">{offer.title}</p>
                        <p className="text-xs text-gray-500">
                          Use code <span className="font-semibold">{offer.couponCode}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Operational Hours */}
            <section>
              <h2 className="text-xl font-bold text-gray-900">Operational Hours</h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Monday – Sunday</span>
                  <span className="font-semibold text-gray-900">
                    {salon.operatingHours?.split(" (")[0] || "10:00 AM – 09:00 PM"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Status</span>
                  <span
                    className={cn(
                      "font-semibold",
                      salon.isOpenNow ? "text-green-600" : "text-red-500"
                    )}
                  >
                    {salon.isOpenNow ? "Open Now" : "Closed"}
                  </span>
                </div>
              </div>
            </section>

            {/* Experience Quality */}
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <h2 className="font-bold text-gray-900">Experience Quality</h2>
              <div className="mt-4 flex items-center gap-3">
                <span className="w-24 shrink-0 text-xs text-gray-500">Overall Rating</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-purple-100">
                  <div
                    className="h-full rounded-full bg-brand-purple-600"
                    style={{ width: `${(salon.rating / 5) * 100}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-xs font-semibold text-gray-800">
                  {salon.rating}
                </span>
              </div>
              <p className="mt-3 text-xs text-gray-500">
                Based on {salon.totalReviews.toLocaleString()} verified client reviews.
              </p>
            </section>
          </div>

          {/* ── Right column: services ── */}
          <div className="lg:col-span-2">
            {services.length > 0 ? (
              <ServiceTabs services={services} />
            ) : (
              <p className="py-10 text-center text-sm text-gray-400">
                This salon hasn&apos;t published its service menu yet.
              </p>
            )}

            {/* Real client reviews — parlour-specific ratings */}
            <div className="mt-10">
              <ReviewList reviews={reviews} averageRating={salon.rating} />
            </div>

            {/* Booking CTA */}
            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#FDF2F4] to-[#F4E1D2]/30 px-6 py-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-semibold text-[#B76E79]">
                  Ready to transform your look?
                </p>
                <p className="mt-0.5 text-sm text-gray-600">
                  {items.length > 0
                    ? `${items.length} service${items.length > 1 ? "s" : ""} selected · ${formatPrice(total())}`
                    : "Selected services will be added to your booking summary."}
                </p>
              </div>
              <button
                onClick={handleBook}
                disabled={items.length === 0}
                className="shrink-0 rounded-xl bg-gradient-to-r from-[#B76E79] to-[#E88292] px-8 py-3 text-sm font-semibold text-white shadow-md shadow-[#B76E79]/20 transition-all hover:from-[#A05A65] hover:to-[#B76E79] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Book Your Slot
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Login prompt for unauthenticated users */}
      <LoginPromptModal
        open={showLoginModal}
        onClose={closeLoginModal}
        redirectTo={`/salon/${slug}`}
      />

      {/* 3-step booking flow — carries over any services already added */}
      <BookingWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        salon={salon}
        services={services}
        servicesLoading={isServicesLoading}
        initialServiceIds={items.map((i) => i.service.id)}
      />
    </div>
  );
}
