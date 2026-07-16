"use client";
import { useEffect, useState } from "react";

/**
 * Returns true only after the component has mounted on the client.
 * Use this to avoid Zustand persist hydration mismatches in Next.js.
 */
export function useHydration() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  return hydrated;
}
