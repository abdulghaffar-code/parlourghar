"use client";
import { Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { useAuthStore } from "@/store/authStore";
import { authWebUrl } from "@/lib/auth-redirect";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

// Dev-mode (AUTH_STRATEGY=token-exchange) hand-off target: auth-web redirects
// here with a one-time token after a successful login/register. Redeems it
// for a real session, then sends the salon owner on to onboarding/dashboard.
function AuthCallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { setAuth } = useAuthStore();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const token = params.get("token");
    const redirectTo = params.get("redirect_to") || "/dashboard";

    if (!token) {
      router.replace(redirectTo);
      return;
    }

    axios
      .post(`${API_URL}/auth/exchange`, { token })
      .then(({ data }) => {
        setAuth(data.user, data.tokens.accessToken, data.tokens.refreshToken);
        router.replace(redirectTo);
      })
      .catch(() => {
        window.location.href = authWebUrl("/login", redirectTo);
      });
  }, [params, router, setAuth]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-600 border-t-transparent" />
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <AuthCallbackInner />
    </Suspense>
  );
}
