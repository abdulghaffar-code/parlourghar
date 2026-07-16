import type { Metadata } from "next";
import { HeroSearch } from "@/components/home/HeroSearch";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { FeaturedSalons } from "@/components/home/FeaturedSalons";
import { TrustBadges } from "@/components/home/TrustBadges";

export const metadata: Metadata = {
  title: "ParlourGhar — Premium Beauty & Salon Bookings in Karachi",
};

export default function HomePage() {
  return (
    <>
      <HeroSearch />
      <CategoryGrid />
      <FeaturedSalons />
      <TrustBadges />
    </>
  );
}
