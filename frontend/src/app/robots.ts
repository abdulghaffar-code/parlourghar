import type { MetadataRoute } from "next";

const SITE_URL = "https://www.findparlour.com";

/**
 * Served at /robots.txt (Next.js file-convention route). Keeps crawlers out
 * of the merchant dashboard, admin panel, and auth flows — none of those are
 * content search should ever surface — while leaving every public marketing
 * and salon-discovery page open.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/parlour/",
        "/admin/",
        "/login",
        "/register",
        "/forgot-password",
        "/verify-email",
        "/reset-password",
        "/complete-profile",
        "/appointments",
        "/favorites",
        "/profile",
        "/notifications",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
