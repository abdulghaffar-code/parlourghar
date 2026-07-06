import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ParlourGhar — Control Room",
  description: "ParlourGhar Admin Panel",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
