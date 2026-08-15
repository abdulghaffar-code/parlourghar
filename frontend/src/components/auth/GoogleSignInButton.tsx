"use client";
import { useEffect, useRef, useState } from "react";
import { authApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";

const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

// The GSI script is shared across every mount of this component (e.g. login
// + register pages navigated between) — load it once, reuse the promise.
let gsiLoadPromise: Promise<void> | null = null;
function loadGsiScript(): Promise<void> {
  if (gsiLoadPromise) return gsiLoadPromise;
  gsiLoadPromise = new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In"));
    document.head.appendChild(script);
  });
  return gsiLoadPromise;
}

interface GoogleSignInButtonProps {
  onSuccess: (user: any) => void;
  onError?: (message: string) => void;
}

/** Renders Google's official "Continue with Google" button and exchanges the
 * resulting ID token for a real ParlourGhar session via POST /auth/google. */
export function GoogleSignInButton({ onSuccess, onError }: GoogleSignInButtonProps) {
  // Google's renderButton() only accepts a fixed pixel width (no percentage/
  // "auto" support) — a hardcoded width overflowed narrow containers on
  // mobile and left dead space on wide ones. containerRef gets measured and
  // the button gets re-rendered at that width whenever it changes.
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const { setAuth } = useAuthStore();
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!clientId) {
      // Not configured yet — fail quietly with a helpful inline notice
      // instead of a broken/nonfunctional button.
      setUnavailable(true);
      return;
    }

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;

    function renderAtCurrentWidth() {
      if (!buttonRef.current || !containerRef.current) return;
      const google = (window as any).google;
      // Google's button clamps between ~200 and 400px regardless — matching
      // that range here keeps our measurement from requesting something
      // it'd ignore anyway.
      const measured = Math.floor(containerRef.current.getBoundingClientRect().width);
      const width = Math.min(400, Math.max(200, measured || 360));
      buttonRef.current.innerHTML = ""; // clear the previous render before re-rendering at the new width
      google.accounts.id.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        width,
        text: "continue_with",
        shape: "pill",
      });
    }

    loadGsiScript()
      .then(() => {
        if (cancelled || !buttonRef.current) return;
        const google = (window as any).google;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: { credential: string }) => {
            try {
              const { data } = await authApi.google(response.credential);
              setAuth(data.user);
              onSuccess(data.user);
            } catch (err: any) {
              onError?.(
                err?.response?.data?.message ?? "Google sign-in failed. Please try again."
              );
            }
          },
        });
        renderAtCurrentWidth();

        if (containerRef.current && typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(() => {
            // Debounced — a container mid-drag-resize (or a layout that's
            // still settling on load) would otherwise re-render the button
            // dozens of times a second.
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(renderAtCurrentWidth, 150);
          });
          resizeObserver.observe(containerRef.current);
        }
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true);
      });

    return () => {
      cancelled = true;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
    };
  }, [onSuccess, onError, setAuth]);

  if (unavailable) return null;

  return (
    <div ref={containerRef} className="w-full">
      <div ref={buttonRef} className="flex w-full justify-center" />
    </div>
  );
}
