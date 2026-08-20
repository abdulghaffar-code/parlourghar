import type { Metadata } from "next";

// reviews/page.tsx is a client component, so it can't export `metadata`
// itself — see find-parlour/layout.tsx for the same pattern.
export const metadata: Metadata = {
  title: "Reviews",
  description:
    "Read real client reviews of beauty salons and parlours across Karachi, verified from completed bookings on Findparlour.",
  alternates: { canonical: "/reviews" },
};

export default function ReviewsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
