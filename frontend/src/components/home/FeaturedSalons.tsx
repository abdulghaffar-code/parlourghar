"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useFeaturedSalons } from "@/hooks/useSalons";
import { MOCK_SALONS } from "@/lib/mock-data";
import { StaggerReveal } from "@/components/effects/TextReveal";
import { SalonCarouselSection, type SalonCarouselHandle } from "@/components/home/SalonCarousel";

export function FeaturedSalons() {
  const { data: salons, isLoading, isError } = useFeaturedSalons();
  const carouselRef = useRef<SalonCarouselHandle>(null);
  const [navState, setNavState] = useState({ canPrev: false, canNext: true });

  const displaySalons = salons ?? (isError ? MOCK_SALONS : null);

  return (
    <section className="relative overflow-hidden bg-[#FAF8F7] py-24">
      {/* A single soft accent — minimal, not decorative clutter */}
      <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 -translate-y-1/3 translate-x-1/3 rounded-full bg-[#B8536B]/5 blur-[110px]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <StaggerReveal className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#B8536B]/20 bg-[#B8536B]/5 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#B8536B]">
              Featured Partners
            </span>
            <h2 className="mt-4 font-display text-4xl font-medium tracking-tight text-[#2B1E20] sm:text-5xl">
              Partner Salons You&apos;ll Love
            </h2>
            <p className="mt-2 text-base text-[#2B1E20]/55">
              Discover top-rated beauty spots in Karachi.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {/* Carousel nav — lives near the heading, not pasted on the cards */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => carouselRef.current?.prev()}
                disabled={!navState.canPrev}
                aria-label="Previous salons"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2B1E20]/12 text-[#2B1E20] transition-colors duration-200 hover:border-[#B8536B]/40 hover:text-[#B8536B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8536B] disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => carouselRef.current?.next()}
                disabled={!navState.canNext}
                aria-label="Next salons"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#2B1E20]/12 text-[#2B1E20] transition-colors duration-200 hover:border-[#B8536B]/40 hover:text-[#B8536B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8536B] disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <Link
              href="/find-parlour"
              className="group inline-flex items-center gap-2 rounded-full border border-[#2B1E20]/15 px-5 py-2.5 text-sm font-medium text-[#2B1E20] transition-colors duration-200 hover:border-[#B8536B]/40 hover:text-[#B8536B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8536B]"
            >
              View All Partners
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </StaggerReveal>

        <SalonCarouselSection
          ref={carouselRef}
          salons={displaySalons || []}
          isLoading={isLoading}
          isError={isError && !displaySalons}
          onStateChange={setNavState}
        />
      </div>
    </section>
  );
}
