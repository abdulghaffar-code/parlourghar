import type { Metadata } from "next";
import { SalonDetailClient } from "./SalonDetailClient";

const SITE_URL = "https://www.findparlour.com";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://parlourghar-api-2w92h.ondigitalocean.app";

type SalonSummary = {
  name?: string;
  area?: string;
  address?: string;
  about?: string;
  rating?: number;
  totalReviews?: number;
  lat?: number;
  lng?: number;
  phone?: string;
  whatsapp?: string;
  coverBannerUrl?: string;
  coverImage?: string;
  logoUrl?: string;
  images?: string[];
  workingHours?: { dayOfWeek: number; openTime: string; closeTime: string; isOffDay: boolean }[];
};

/** BeautySalon JSON-LD — lets Google show star ratings, address, and hours
 * directly in search results ("rich snippets") instead of a plain blue link.
 * Skips aggregateRating entirely when there are no reviews yet: schema.org
 * (and Google) reject/ignore a rating with a zero review count, and showing
 * one anyway would misrepresent a brand-new salon as already-reviewed. */
function buildSalonJsonLd(salon: SalonSummary, slug: string) {
  const url = `${SITE_URL}/salon/${slug}`;
  const image = salon.coverBannerUrl || salon.coverImage || salon.logoUrl;
  const images = [image, ...(salon.images ?? [])].filter(Boolean);

  const openingHoursSpecification = (salon.workingHours ?? [])
    .filter((h) => !h.isOffDay)
    .map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${
        ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][h.dayOfWeek]
      }`,
      opens: h.openTime,
      closes: h.closeTime,
    }));

  return {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: salon.name,
    url,
    ...(images.length ? { image: images } : {}),
    ...(salon.address ? { address: { "@type": "PostalAddress", streetAddress: salon.address, addressLocality: salon.area ?? "Karachi", addressCountry: "PK" } } : {}),
    ...(salon.lat && salon.lng ? { geo: { "@type": "GeoCoordinates", latitude: salon.lat, longitude: salon.lng } } : {}),
    ...(salon.phone || salon.whatsapp ? { telephone: salon.phone || salon.whatsapp } : {}),
    ...(salon.rating && salon.totalReviews
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: salon.rating, reviewCount: salon.totalReviews } }
      : {}),
    ...(openingHoursSpecification.length ? { openingHoursSpecification } : {}),
  };
}

/** BreadcrumbList JSON-LD — gives Google a clean "Home > Find a Parlour >
 * [Salon Name]" trail to show under the search result instead of the raw
 * URL, and reinforces find-parlour as this page's parent in the site's
 * structure. */
function buildBreadcrumbJsonLd(salon: SalonSummary, slug: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Find a Parlour", item: `${SITE_URL}/find-parlour` },
      { "@type": "ListItem", position: 3, name: salon.name, item: `${SITE_URL}/salon/${slug}` },
    ],
  };
}

// Server-side fetch, used only to build metadata — the client component
// below does its own full data fetch (with caching/loading states) via
// react-query, so this stays a lightweight, best-effort call.
async function fetchSalon(slug: string): Promise<SalonSummary | null> {
  try {
    const res = await fetch(`${API_URL}/salons/${slug}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    return (await res.json()) as SalonSummary;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const salon = await fetchSalon(slug);

  if (!salon) {
    return {
      title: "Salon Not Found",
      alternates: { canonical: `/salon/${slug}` },
    };
  }

  // "Parlour" appears explicitly in the title/description — not just the
  // salon's own name — because that's the actual term people search for
  // locally, and every one of these pages is a real shot at ranking for
  // "[area] parlour" style searches.
  const title = `${salon.name} — Beauty Parlour in ${salon.area ?? "Karachi"}`;
  const description = salon.about
    ? salon.about.slice(0, 155)
    : `Book ${salon.name}, a beauty parlour in ${salon.area ?? "Karachi"}. Rated ${salon.rating ?? "5"}★ — real-time availability, instant WhatsApp confirmation, and verified reviews on Findparlour.`;
  const image = salon.coverBannerUrl || salon.coverImage || salon.logoUrl || "/logo/logo-full.png";
  const url = `${SITE_URL}/salon/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: `/salon/${slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      images: [{ url: image, width: 1200, height: 630, alt: salon.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function SalonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Same URL + revalidate window as generateMetadata's call above — Next.js
  // dedupes identical fetch() calls within one request, so this doesn't cost
  // a second round-trip to the backend.
  const salon = await fetchSalon(slug);

  return (
    <>
      {salon && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(buildSalonJsonLd(salon, slug)).replace(/</g, "\\u003c") }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd(salon, slug)).replace(/</g, "\\u003c") }}
          />
        </>
      )}
      <SalonDetailClient slug={slug} />
    </>
  );
}
