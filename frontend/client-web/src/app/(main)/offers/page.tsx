"use client";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { DealCard } from "@/components/offers/DealCard";
import { CouponBox } from "@/components/offers/CouponBox";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useOffers } from "@/hooks/useOffers";
import { MOCK_OFFERS } from "@/lib/mock-data";

export default function OffersPage() {
  const { data: offers, isLoading, isError } = useOffers();
  const [email, setEmail] = useState("");

  const displayOffers = offers ?? (isError ? MOCK_OFFERS : null);

  return (
    <div className="min-h-screen bg-white">
      {/* Hero banner */}
      <div className="relative h-72 overflow-hidden sm:h-80">
        <Image
          src="https://images.unsplash.com/photo-1519741497674-611481863552?w=1400&q=80"
          alt="Karachi Monsoon Glow Sale"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-16">
          <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-magenta-500/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            Seasonal Highlight
          </span>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            Karachi Monsoon <br /> Glow Sale
          </h1>
          <p className="mt-2 max-w-sm text-sm text-white/80">
            Beat the humidity with our specialized skin and hair treatments. Flat 20%
            off on all bridal combos for a limited time.
          </p>
          <div className="mt-5">
            <CouponBox code="KARACHIGLOW20" />
          </div>
        </div>

        <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-xl bg-black/50 px-3 py-2 backdrop-blur-sm">
          <div className="flex -space-x-2">
            {[
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=40&q=80",
              "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=40&q=80",
            ].map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={src}
                alt=""
                className="h-7 w-7 rounded-full border-2 border-white object-cover"
              />
            ))}
          </div>
          <span className="text-xs text-white">+1.2k booked this week</span>
        </div>
      </div>

      {/* Deal cards */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Featured Treatment Combos</h2>
            <p className="text-sm text-gray-500">Curated beauty packages at unbeatable prices.</p>
          </div>
          <div className="flex gap-2">
            <button className="flex h-8 w-8 items-center justify-center rounded-full border hover:bg-gray-50">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button className="flex h-8 w-8 items-center justify-center rounded-full border hover:bg-gray-50">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {isLoading ? (
          <LoadingSpinner label="Loading deals…" />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(displayOffers ?? []).map((offer) => (
              <DealCard key={offer.id} offer={offer} />
            ))}
          </div>
        )}

        {/* Newsletter CTA */}
        <div className="mt-14 overflow-hidden rounded-2xl bg-brand-purple-600 px-8 py-10">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-xl font-bold text-white">
                Never miss a beauty deal!
              </h3>
              <p className="mt-1 text-sm text-white/75">
                Join our inner circle for early access to flash sales and exclusive
                Karachi salon promos.
              </p>
            </div>
            <div className="flex w-full max-w-sm items-center overflow-hidden rounded-xl bg-white">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 px-4 py-2.5 text-sm outline-none"
              />
              <button className="shrink-0 bg-brand-magenta-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600">
                Subscribe
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
