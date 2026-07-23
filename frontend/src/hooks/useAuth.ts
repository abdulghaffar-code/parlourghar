"use client";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api-client";

// Login/register now happen exclusively in auth-web — see
// SHARED_AUTH_PROMPT.md. This app only ever consumes the resulting session.
export function useLogout() {
  const { clearAuth } = useAuthStore();

  return () => {
    // Revoke the refresh token server-side so it can't be replayed even if
    // it leaked. Best-effort — logout must still succeed if the API is down.
    const refreshToken = localStorage.getItem("refreshToken");
    if (refreshToken) {
      authApi.logout(refreshToken).catch(() => {});
    }
    clearAuth();
    window.location.href = "/";
  };
}
