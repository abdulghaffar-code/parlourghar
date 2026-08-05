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
        google.accounts.id.renderButton(buttonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          width: 360,
          text: "continue_with",
          shape: "pill",
        });
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true);
      });

    return () => {
      cancelled = true;
    };
  }, [onSuccess, onError, setAuth]);

  if (unavailable) return null;

  return <div ref={buttonRef} className="flex w-full justify-center" />;
}
