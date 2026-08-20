import type { Metadata } from "next";
import { Playfair_Display, Manrope } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { Providers } from "./providers";

// Display face — editorial serif for headings, matches the Rose Quartz
// Luxe salon-brand direction (was Inter for everything, which read flat).
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
  preload: false,
});

// Body face — warm geometric sans, pairs with the serif without competing.
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-sans",
  display: "swap",
  // Declaring multiple weights makes Next preload all woff2 files on every
  // page, but most pages only render 1-2 of them above the fold within a
  // few seconds — Chrome then flags the rest as unused preloads (harmless
  // console noise, not a real bug). Disabling preload here still loads the
  // font normally via the injected stylesheet, just without the early
  // <link rel="preload"> hint that was going stale on most routes.
  preload: false,
});

const SITE_URL = "https://www.findparlour.com";
const DEFAULT_DESCRIPTION =
  "Discover top-rated beauty artists and spas in your locality. Real-time availability, verified reviews, and instant bookings across Karachi.";

export const metadata: Metadata = {
  // Without this, every relative URL below (OG image, etc.) resolves against
  // whatever host actually served the request — fine on the real domain,
  // but wrong on any preview/alias deployment, and Next.js warns about a
  // missing metadataBase on every build without it.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Findparlour",
    template: "%s | Findparlour",
  },
  description: DEFAULT_DESCRIPTION,
  keywords: ["beauty salon", "karachi", "bridal makeup", "hair styling", "booking", "salon booking app", "parlour Karachi"],
  alternates: { canonical: "/" },
  // Google Search Console — confirms domain ownership so we can submit the
  // sitemap and see indexing/search-performance data.
  verification: {
    google: "9GmYawWVPVNY7oIi-Rd4uee2nHWbw9BdOrg2yBGkOv4",
  },
  openGraph: {
    type: "website",
    locale: "en_PK",
    siteName: "Findparlour",
    title: "Findparlour",
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    images: [{ url: "/logo/logo-full.png", width: 1200, height: 630, alt: "Findparlour" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Findparlour",
    description: DEFAULT_DESCRIPTION,
    images: ["/logo/logo-full.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${playfair.variable} ${manrope.variable}`} data-scroll-behavior="smooth">
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
        <SpeedInsights />
      </body>
    </html>
  );
}
