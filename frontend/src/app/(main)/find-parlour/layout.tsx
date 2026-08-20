import type { Metadata } from "next";

// find-parlour/page.tsx is a client component ("use client", for the live
// filters/search), so it can't export `metadata` itself — a sibling
// layout.tsx can, since layouts are always server components even when
// their page isn't. This is the main salon-discovery page on the whole
// site, so it needs its own title/description instead of falling back to
// the generic site-wide default.
export const metadata: Metadata = {
  title: "Find a Parlour",
  description:
    "Browse and filter beauty salons and parlours across Karachi by area, service, and price. Real-time availability and instant WhatsApp booking on Findparlour.",
  alternates: { canonical: "/find-parlour" },
};

export default function FindParlourLayout({ children }: { children: React.ReactNode }) {
  return children;
}
