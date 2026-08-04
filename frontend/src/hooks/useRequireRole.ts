"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import type { UserRole } from "@/types";

/** Redirects to /login (preserving the current path) unless the signed-in user has one of `allowedRoles`. */
export function useRequireRole(allowedRoles: UserRole[]) {
  const [hydrated, setHydrated] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useAuthStore.persist.hasHydrated());
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated || !user || !allowedRoles.includes(user.role)) {
      router.replace(`/login?redirect_to=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, isAuthenticated, user, pathname, router, allowedRoles]);

  const allowed = hydrated && isAuthenticated && !!user && allowedRoles.includes(user.role);
  return { hydrated, allowed };
}
