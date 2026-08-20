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
  coverBannerUrl?: string;
  coverImage?: string;
  logoUrl?: string;
};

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

  const title = `${salon.name} — ${salon.area ?? "Karachi"}`;
  const description = salon.about
    ? salon.about.slice(0, 155)
    : `Book ${salon.name} in ${salon.area ?? "Karachi"}. Rated ${salon.rating ?? "5"}★ — real-time availability, instant WhatsApp confirmation, and verified reviews on Findparlour.`;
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
  return <SalonDetailClient slug={slug} />;
}
