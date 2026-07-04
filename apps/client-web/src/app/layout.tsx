import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "ParlourGhar — Premium Beauty & Salon Bookings in Karachi",
    template: "%s | ParlourGhar",
  },
  description:
    "Discover top-rated beauty artists and spas in your locality. Real-time availability, verified reviews, and instant bookings across Karachi.",
  keywords: ["beauty salon", "karachi", "bridal makeup", "hair styling", "booking"],
  openGraph: {
    type: "website",
    locale: "en_PK",
    siteName: "ParlourGhar",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
