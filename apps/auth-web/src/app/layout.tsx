import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Sign In — ParlourGhar",
    template: "%s | ParlourGhar",
  },
  description: "Sign in or create your ParlourGhar account.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <head />
      <body suppressHydrationWarning className="min-h-screen bg-gray-50">
        {children}
      </body>
    </html>
  );
}
