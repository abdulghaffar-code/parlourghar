"use client";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useFeaturedSalons } from "@/hooks/useSalons";
import { MOCK_SALONS } from "@/lib/mock-data";
import { StaggerReveal } from "@/components/effects/TextReveal";
import { SalonCarouselSection } from "@/components/home/SalonCarousel";

export function FeaturedSalons() {
  const { data: salons, isLoading, isError } = useFeaturedSalons();

  const displaySalons = salons ?? (isError ? MOCK_SALONS : null);

  return (
    <section className="relative py-24 bg-gradient-to-b from-white to-[#FAF7F2] overflow-hidden">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 right-0 h-80 w-80 rounded-full bg-[#B76E79]/8 blur-[100px]" />
        <div className="absolute bottom-0 left-1/4 h-60 w-60 rounded-full bg-[#F4E1D2]/30 blur-[100px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
        <StaggerReveal className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B76E79]/10 px-4 py-1.5 text-xs font-semibold text-[#B76E79]">
              <Sparkles className="h-3.5 w-3.5" />
              Featured Partners
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#2C2C2C] tracking-tight sm:text-4xl">
              Partner Salons You&apos;ll Love
            </h2>
            <p className="mt-1 text-[#2C2C2C]/50 font-medium">
              Swipe through top-rated beauty spots in Karachi.
            </p>
          </div>
          <Link
            href="/find-parlour"
            className="group flex items-center gap-2 text-sm font-bold text-[#B76E79] hover:text-[#A05A65] transition-colors bg-[#B76E79]/5 hover:bg-[#B76E79]/10 px-5 py-2.5 rounded-full shrink-0"
          >
            View All Partners
            <ArrowRight className="h-4 w-4 transform transition-transform group-hover:translate-x-1" />
          </Link>
        </StaggerReveal>

        <div className="mt-10">
          <SalonCarouselSection
            salons={displaySalons || []}
            isLoading={isLoading}
            isError={isError && !displaySalons}
          />
        </div>
      </div>
    </section>
  );
}
