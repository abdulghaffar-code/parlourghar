import type { Metadata } from "next";
import { HeroSearch } from "@/components/home/HeroSearch";
import { StatsSection } from "@/components/home/StatsSection";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { LatestBlogSection } from "@/components/home/LatestBlogSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { FeaturedSalons } from "@/components/home/FeaturedSalons";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { MapCoverageSection } from "@/components/home/MapCoverageSection";
import { TrustBadges } from "@/components/home/TrustBadges";
import { MobileAppSection } from "@/components/home/MobileAppSection";
import { FloatingParticlesWrapper } from "./FloatingParticlesWrapper";

export const metadata: Metadata = {
  // absolute, not a plain string — the root layout's title.template
  // ("%s | Findparlour") would otherwise wrap this into "...Karachi |
  // Findparlour" on top of the "Findparlour |" already at the front,
  // rendering "Findparlour | ... Karachi | Findparlour" in the tab/SERP.
  title: { absolute: "Findparlour | Best Beauty Parlour & Salon Booking App in Karachi" },
  description:
    "Find and book the best beauty parlours and salons in Karachi. Real-time availability, verified reviews, and instant WhatsApp booking — pay at the parlour, no upfront payment.",
};

export default function HomePage() {
  return (
    <>
      <FloatingParticlesWrapper />
      <HeroSearch />
      {/* All partner salons right under the hero — the catalogue is the first
          thing a visitor sees, with the trust stats band below it. */}
      <FeaturedSalons />
      <StatsSection />
      <CategoryGrid />
      <LatestBlogSection />
      <HowItWorksSection />
      <TestimonialsSection />
      <MapCoverageSection />
      <TrustBadges />
      <MobileAppSection />
    </>
  );
}
