"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { MapPin, Star, Heart, Tag, Gift, ChevronRight, Clock, Eye, ArrowLeft } from "lucide-react";
import { ServiceTabs } from "@/components/salon/ServiceTabs";
import { ReviewList } from "@/components/salon/ReviewList";
import { SalonGallery } from "@/components/salon/SalonGallery";
import { SalonShowcase } from "@/components/salon/SalonShowcase";
import { StaffSection } from "@/components/salon/StaffSection";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useSalonBySlug, useSalonServices, useSalonReviews, useSalonStaff } from "@/hooks/useSalons";
import { useOffers } from "@/hooks/useOffers";
import { useFavorites, useAddFavorite, useRemoveFavorite } from "@/hooks/useFavorites";
import { useBookingStore } from "@/store/bookingStore";
import { useAuthStore } from "@/store/authStore";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { MOCK_SALONS } from "@/lib/mock-data";
import { cn, formatPrice } from "@/lib/utils";
import type { Service } from "@/types";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Code-split out of the main page bundle — mapbox-gl (and its statically-
// imported CSS) is a ~500KB module that was otherwise loading on every
// salon-page visit regardless of whether anyone ever scrolled down to the
// "Location" section, and was the single biggest contributor to a very poor
// Lighthouse performance score (huge Total Blocking Time). ssr:false since
// it touches `window`/WebGL and only makes sense once mounted in the
// browser; ImageUploadTile-style skeleton keeps the section's height stable
// so this doesn't introduce its own layout shift while loading.
const SalonLocationMap = dynamic(
  () => import("@/components/salon/SalonLocationMap").then((m) => m.SalonLocationMap),
  {
    ssr: false,
    loading: () => (
      <section>
        <h2 className="text-xl font-bold text-gray-900">Location</h2>
        <div className="mt-3 h-56 w-full animate-pulse rounded-2xl border border-gray-200 bg-gray-50" />
      </section>
    ),
  }
);

export function SalonDetailClient({ slug }: { slug: string }) {
  const { data: apiSalon, isLoading } = useSalonBySlug(slug);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();

  const mockFallback = MOCK_SALONS.find((s) => s.slug === slug);
  // MOCK_SALONS[3] here exists only to keep the hooks below (and the
  // setSalon effect) from crashing on `undefined` before the real
  // not-found branch runs — it is never what actually renders. A genuinely
  // broken/typo'd/deleted salon URL used to silently render this demo
  // salon's fake name, rating, and photos as if it were a real result (the
  // <title> correctly said "Salon Not Found" while the page body showed
  // "Zara's Signature Salon"); see the `!apiSalon && !mockFallback` check
  // further down for the actual fix.
  const salon = apiSalon ?? mockFallback ?? MOCK_SALONS[3];

  // Real service menu for the salon, from GET /salons/:id/services.
  // Gate on the real API salon id so no request fires while falling back to mock.
  const {
    data: apiServices,
    isLoading: isServicesLoading,
    isError: isServicesError,
    refetch: refetchServices,
  } = useSalonServices(apiSalon?.id ?? "");
  const services: Service[] = apiServices ?? [];

  // Real client reviews for this salon
  const { data: salonReviews } = useSalonReviews(apiSalon?.id ?? "");
  const reviews = salonReviews ?? [];

  // Staff (name + role) — public "meet the team" listing
  const { data: staff, isLoading: isStaffLoading } = useSalonStaff(apiSalon?.id ?? "");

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
      else addFavorite.mutate({ salonId: salon.id, salon });
    });
  }

  function handleBook() {
    requireAuth(() => setWizardOpen(true));
  }

  if (isLoading) {
    return <LoadingSpinner className="py-32" label="Loading salon…" />;
  }

  // Fetch completed and came back empty, and the slug isn't one of the
  // known demo salons either — this is a dead/mistyped/deleted link.
  if (!apiSalon && !mockFallback) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 bg-[#FBF4F1] px-4 text-center">
        <p className="text-2xl font-bold text-gray-900">Salon Not Found</p>
        <p className="max-w-sm text-sm text-gray-500">
          This salon may have been removed, or the link you followed is incorrect.
        </p>
        <Link
          href="/find-parlour"
          className="mt-2 rounded-xl bg-brand-purple-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-purple-700"
        >
          Browse All Parlours
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF4F1] pb-16">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* ── Breadcrumb ── */}
        <nav className="flex items-center gap-1.5 text-xs text-gray-500">
          <Link
            href="/find-parlour"
            aria-label="Back to parlours"
            title="Back to parlours"
            className="-ml-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-brand-purple-50 hover:text-brand-purple-700"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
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
            <div className="min-w-0">
              <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
                {salon.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple-50 px-3 py-1.5 text-sm font-semibold text-gray-800">
                  <Star className="h-4 w-4 fill-brand-purple-600 text-brand-purple-600" />
                  {salon.rating}
                </span>
                {/* Page-view count — shown instead of the review count, which
                    sits at 0 for most salons until their first completed
                    booking, reading as broken rather than just "new". */}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-600">
                  <Eye className="h-4 w-4 text-gray-400" />
                  {(salon.viewCount ?? 0).toLocaleString()} views
                </span>
                <a
                  href={
                    salon.lat && salon.lng
                      ? `https://www.google.com/maps/search/?api=1&query=${salon.lat},${salon.lng}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          salon.address || `${salon.area}, Karachi`
                        )}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-gray-600 hover:text-brand-purple-700 hover:underline"
                >
                  <MapPin className="h-4 w-4 shrink-0" />
                  {salon.address || `${salon.area}, Karachi`}
                </a>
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

        {/* ── Banner + logo badge — the portfolio photo strip that used to
             run under this now shows further down as the animated showcase
             under "About the Salon" instead ── */}
        <div className="mt-6">
          <SalonGallery salon={salon} />
        </div>

        {/* ── Body — two columns below the gallery: left carries the
             salon's info (timings, staff), right carries the buying
             decision (services → offers → book-slot CTA → location, so the
             map sits right under "Ready to transform your look?"). About,
             the photo showcase, and reviews run full-width beneath both
             columns — see the section after this grid. On mobile the stack
             order flips to services-first (the buying decision) then
             timings/staff below; desktop keeps left-then-right via the
             lg:order override. ── */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* ── Left: Timings → Staff ── */}
          <div className="order-2 space-y-10 lg:order-1 lg:col-span-5">
            {/* Timings */}
            <section>
              <h2 className="text-xl font-bold text-gray-900">Timings</h2>
              {salon.workingHours && salon.workingHours.length > 0 ? (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {salon.workingHours.map((h) => (
                    <div
                      key={h.dayOfWeek}
                      className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm"
                    >
                      <span className="font-medium text-gray-700">{DAY_NAMES[h.dayOfWeek]}</span>
                      {h.isOffDay ? (
                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-500">
                          Closed
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs font-semibold text-brand-purple-700">
                          <Clock className="h-3 w-3" />
                          {h.openTime} – {h.closeTime}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 space-y-2 rounded-2xl border border-gray-200 p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Monday – Sunday</span>
                    <span className="font-semibold text-gray-900">
                      {salon.operatingHours?.split(" (")[0] || "10:00 AM – 09:00 PM"}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* Meet the Team */}
            <StaffSection staff={staff} isLoading={isStaffLoading} />
          </div>

          {/* ── Right: Services & Pricing → Offers → Book Slot → Location ── */}
          <div className="order-1 space-y-6 lg:order-2 lg:col-span-7">
            {/* Services & Pricing — each card already shows its duration
                ("X mins") right under the service name */}
            <section>
              <h2 className="text-xl font-bold text-gray-900">Services &amp; Pricing</h2>
              <div className="mt-4">
                {services.length > 0 ? (
                  <ServiceTabs services={services} />
                ) : (
                  <p className="py-10 text-center text-sm text-gray-400">
                    This salon hasn&apos;t published its service menu yet.
                  </p>
                )}
              </div>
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

            {/* Book Slot CTA — sticky so it stays reachable while scrolling
                through a long service menu */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#FBF1F3] to-[#F6D6DB]/30 px-6 py-5 sm:flex-row sm:items-center lg:sticky lg:bottom-6">
              <div>
                <p className="font-semibold text-[#B8536B]">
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
                className="relative shrink-0 rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-8 py-3 text-sm font-semibold text-white shadow-md shadow-[#B8536B]/20 transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {items.length > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-bold text-[#B8536B] shadow-md ring-2 ring-[#FBF1F3]">
                    {items.length}
                  </span>
                )}
                Book Your Slot
              </button>
            </div>

            {/* Location — static pin + "Get Directions" out to Google Maps,
                showing exactly what the salon owner pinned during onboarding */}
            <SalonLocationMap salon={salon} />
          </div>
        </div>

        {/* ── About → Photo Showcase → Reviews — full width, like the
             banner, instead of boxed into the narrower columns above ── */}
        <div className="mt-14 space-y-10">
          {/* About — only when the owner actually wrote one (Parlour Panel →
              Media page). No generic placeholder text when they haven't;
              the section simply doesn't render. */}
          {salon.about && (
            <section>
              <h2 className="text-xl font-bold text-gray-900">About the Salon</h2>
              <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-gray-600">
                {salon.about}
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
          )}

          {/* Animated photo showcase — the same portfolio photos uploaded
              from the parlour dashboard (up to 6) that show below the
              banner, crossfading full-width here instead of as thumbnails */}
          <SalonShowcase salon={salon} />

          {/* Real client reviews — parlour-specific ratings (already shows
              its own average-rating heading, so no separate "Experience
              Quality" bar duplicating the title row's star rating) */}
          <ReviewList reviews={reviews} averageRating={salon.rating} />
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
        servicesError={isServicesError}
        onRetryServices={refetchServices}
        initialServiceIds={items.map((i) => i.service.id)}
        staff={staff ?? []}
      />
    </div>
  );
}
