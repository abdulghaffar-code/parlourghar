"use client";
import { useEffect, useState } from "react";

/**
 * Re-renders the calling component every `intervalMs`, returning the current
 * timestamp — the shared tick behind any live countdown/elapsed-time display
 * (booking response timers, appointment countdowns, etc).
 */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
