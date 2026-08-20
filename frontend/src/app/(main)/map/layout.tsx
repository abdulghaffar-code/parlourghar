import type { Metadata } from "next";

// map/page.tsx is a client component (Mapbox needs the browser), so it
// can't export `metadata` itself — see find-parlour/layout.tsx for the
// same pattern and why a sibling layout.tsx works here.
export const metadata: Metadata = {
  title: "Salon Map",
  description:
    "Find beauty salons and parlours near you on an interactive map. See distance, ratings, and directions to every parlour on Findparlour.",
  alternates: { canonical: "/map" },
};

export default function MapPageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
