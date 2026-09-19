import type { MetadataRoute } from "next";

const SITE_URL = "https://www.findparlour.com";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://parlourghar-api-2w92h.ondigitalocean.app";

const STATIC_ROUTES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }[] = [
  { path: "", changeFrequency: "daily", priority: 1 },
  { path: "/find-parlour", changeFrequency: "hourly", priority: 0.9 },
  { path: "/map", changeFrequency: "daily", priority: 0.7 },
  { path: "/reviews", changeFrequency: "daily", priority: 0.6 },
  { path: "/blog", changeFrequency: "daily", priority: 0.7 },
  { path: "/how-to-use", changeFrequency: "monthly", priority: 0.5 },
  { path: "/contact-us", changeFrequency: "monthly", priority: 0.4 },
  { path: "/register", changeFrequency: "yearly", priority: 0.3 },
  { path: "/login", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms-of-service", changeFrequency: "yearly", priority: 0.2 },
  { path: "/cookie-policy", changeFrequency: "yearly", priority: 0.2 },
];

/**
 * Served at /sitemap.xml (Next.js file-convention route). Lists every static
 * marketing page plus every approved salon's own page — that second part is
 * the actual SEO payoff: without it, Google only discovers a salon page by
 * crawling links to it, which is slow and unreliable for a catalog this size.
 * Falls back to the static list alone if the backend is briefly unreachable,
 * rather than failing the whole sitemap.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: `${SITE_URL}${r.path}`,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  let salonEntries: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/salons/all`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const salons = (await res.json()) as { slug?: string }[];
      salonEntries = salons
        .filter((s): s is { slug: string } => Boolean(s.slug))
        .map((s) => ({
          url: `${SITE_URL}/salon/${s.slug}`,
          changeFrequency: "daily",
          priority: 0.8,
        }));
    }
  } catch {
    // Sitemap still ships with the static routes below if the API is briefly unreachable.
  }

  let blogEntries: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/blog?limit=200`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const { posts } = (await res.json()) as { posts: { slug: string; publishedAt: string | null }[] };
      blogEntries = posts.map((p) => ({
        url: `${SITE_URL}/blog/${p.slug}`,
        changeFrequency: "monthly",
        priority: 0.6,
        ...(p.publishedAt ? { lastModified: new Date(p.publishedAt) } : {}),
      }));
    }
  } catch {
    // Same fallback as salons above.
  }

  return [...staticEntries, ...salonEntries, ...blogEntries];
}
