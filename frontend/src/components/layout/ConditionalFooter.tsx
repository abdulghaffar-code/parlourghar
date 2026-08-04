"use client";

import { usePathname } from "next/navigation";
import { Footer } from "./Footer";

export function ConditionalFooter() {
  const pathname = usePathname();

  // Hide footer on the full-screen map page
  if (pathname === "/map") return null;

  return <Footer />;
}
