"use client";
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";

/**
 * Wipes the entire TanStack Query cache whenever the signed-in account
 * changes (login, logout, or switching accounts in the same browser tab —
 * all without a full page reload). Several query keys (e.g. ["bookings","my"],
 * ["favorites"], ["onboarding-progress"]) are scoped to "whoever is currently
 * logged in" rather than embedding a user id, so without this, a component
 * can briefly render the *previous* account's cached server data before its
 * next refetch resolves. Renders nothing — purely a side-effect guard.
 */
export function SessionCacheGuard() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const prevUserId = useRef(userId);

  useEffect(() => {
    if (prevUserId.current !== userId) {
      queryClient.clear();
      prevUserId.current = userId;
    }
  }, [userId, queryClient]);

  return null;
}
