import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en" suppressHydrationWarning>
      <head />
      <body suppressHydrationWarning className="min-h-screen bg-gray-50">
        {children}
      </body>
    </html>
  );
}
