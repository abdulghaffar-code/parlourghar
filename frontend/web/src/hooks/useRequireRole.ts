"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "./useHydration";
import type { UserRole } from "@/types";

/** Redirects to /login (preserving the current path) unless the signed-in user has one of `allowedRoles`. */
export function useRequireRole(allowedRoles: UserRole[]) {
  const hydrated = useHydration();
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated || !user || !allowedRoles.includes(user.role)) {
      router.replace(`/login?redirect_to=${encodeURIComponent(pathname)}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isAuthenticated, user, pathname]);

  const allowed = hydrated && isAuthenticated && !!user && allowedRoles.includes(user.role);
  return { hydrated, allowed };
}
