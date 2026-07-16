"use client";
import { useAuthStore } from "@/store/authStore";

// Login/register now happen exclusively in auth-web — see
// SHARED_AUTH_PROMPT.md. This app only ever consumes the resulting session.
export function useLogout() {
  const { clearAuth } = useAuthStore();

  return () => {
    clearAuth();
    window.location.href = "/";
  };
}
