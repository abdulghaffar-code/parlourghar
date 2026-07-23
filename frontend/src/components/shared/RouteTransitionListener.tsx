"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useRouteLoadingStore } from "@/store/routeLoadingStore";

const MIN_VISIBLE_MS = 500; // let the glam animation actually be seen, even for instant navigations
const SAFETY_TIMEOUT_MS = 6000; // auto-hide if a click didn't lead to a real navigation

/**
 * Shows the GlamLoader the instant the user clicks any internal link, and
 * hides it once the route has actually changed (with a minimum visible time
 * so it doesn't just flash). Mounted once, globally, in Providers.
 */
export function RouteTransitionListener() {
  const pathname = usePathname();
  const { loading, start, stop } = useRouteLoadingStore();
  const shownAtRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Intercept clicks on internal links to start the loader immediately,
  // before Next.js's own <Link> handler runs (it calls preventDefault() to
  // do client-side routing, so we must run in the CAPTURE phase — ahead of
  // that handler — otherwise e.defaultPrevented would already be true).
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // opening in new tab etc.

      const anchor = (e.target as HTMLElement)?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return; // external link
      if (url.pathname === window.location.pathname) return; // same page (hash/query only)

      start();
      shownAtRef.current = Date.now();
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = setTimeout(stop, SAFETY_TIMEOUT_MS);
    }

    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [start, stop]);

  // Once the route has actually changed, hide the loader (respecting a
  // minimum visible duration so fast navigations still show the animation).
  useEffect(() => {
    if (!loading) return;
    const elapsed = shownAtRef.current ? Date.now() - shownAtRef.current : MIN_VISIBLE_MS;
    const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);
    const t = setTimeout(() => {
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
      stop();
    }, remaining);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}
