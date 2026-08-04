"use client";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/lib/api-client";

// Login/register now happen exclusively in auth-web — see
// SHARED_AUTH_PROMPT.md. This app only ever consumes the resulting session.
export function useLogout() {
  const { clearAuth } = useAuthStore();

  return async () => {
    // Revoke the refresh token server-side (read from the httpOnly cookie) so
    // it can't be replayed even if it leaked, and clear the auth cookies.
    // Best-effort — logout must still succeed if the API is down.
    authApi.logout().catch(() => {});
    clearAuth();
    window.location.href = "/";
  };
}
