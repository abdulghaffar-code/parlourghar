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
 * resulting ID token for a real Findparlour session via POST /auth/google. */
export function GoogleSignInButton({ onSuccess, onError }: GoogleSignInButtonProps) {
  // Google's renderButton() only accepts a fixed pixel width (no percentage/
  // "auto" support) — a hardcoded width overflowed narrow containers on
  // mobile and left dead space on wide ones. containerRef gets measured and
  // the button gets re-rendered at that width whenever it changes.
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const { setAuth } = useAuthStore();
  const [unavailable, setUnavailable] = useState(false);

  // LoginForm/RegisterForm pass inline onSuccess/onError callbacks that get a
  // new identity on every parent re-render (e.g. typing in another field).
  // Keeping them out of the init effect's deps — and instead reading the
  // latest via refs from inside the GSI callback — means the effect only
  // runs once per mount. Otherwise every parent re-render re-ran
  // google.accounts.id.initialize(), which triggers Google's own
  // "initialize() is called multiple times" console warning and risks the
  // stale/wrong closure winning the race.
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  });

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
    // Tracks the width the button was last actually rendered at. Without
    // this, re-rendering (innerHTML clear + Google's iframe re-mounting)
    // could itself nudge the container's measured size by a pixel or two —
    // which the ResizeObserver below picks up and reacts to by rendering
    // again, which nudges the size again... a self-triggering loop that
    // visibly flickered the button (and read as the whole page "refreshing"
    // over and over). Skipping the re-render when the clamped width hasn't
    // actually changed breaks that loop at the source.
    let lastRenderedWidth: number | null = null;

    function renderAtCurrentWidth() {
      if (!buttonRef.current || !containerRef.current) return;
      const google = (window as any).google;
      // Google's button clamps between ~200 and 400px regardless — matching
      // that range here keeps our measurement from requesting something
      // it'd ignore anyway.
      const measured = Math.floor(containerRef.current.getBoundingClientRect().width);
      const width = Math.min(400, Math.max(200, measured || 360));
      if (width === lastRenderedWidth) return;
      lastRenderedWidth = width;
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
              onSuccessRef.current(data.user);
            } catch (err: any) {
              onErrorRef.current?.(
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
    // Intentionally empty: onSuccess/onError are read via refs above (see
    // comment near their declaration) and setAuth is a stable zustand action
    // reference — this should run exactly once per mount, not on every
    // parent re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (unavailable) return null;

  return (
    <div ref={containerRef} className="w-full">
      <div ref={buttonRef} className="flex w-full justify-center" />
    </div>
  );
}
