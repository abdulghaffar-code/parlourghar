"use client";

import { useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "./useHydration";

interface GuestGuardReturn {
  /** Whether the user is allowed to proceed (authenticated or is a regular navigation link) */
  isAllowed: boolean;
  /** Whether the login prompt modal should be visible */
  showLoginModal: boolean;
  /** Call this instead of the original onClick. Shows login modal if not authenticated, otherwise calls the callback. */
  requireAuth: (callback?: () => void) => void;
  /** Close the login prompt modal */
  closeLoginModal: () => void;
}

/**
 * Hook to protect interactive actions behind authentication.
 *
 * Usage:
 * ```tsx
 * const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();
 *
 * <button onClick={() => requireAuth(() => {
 *   // your protected action here
 * })}>
 *   Book Now
 * </button>
 *
 * <LoginPromptModal open={showLoginModal} onClose={closeLoginModal} />
 * ```
 */
export function useGuestGuard(): GuestGuardReturn {
  const hydrated = useHydration();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const pathname = usePathname();
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Wait for hydration before determining auth status
  const isAllowed = !hydrated || isAuthenticated;

  const requireAuth = useCallback(
    (callback?: () => void) => {
      if (!hydrated) return;
      if (!isAuthenticated) {
        setShowLoginModal(true);
        return;
      }
      callback?.();
    },
    [hydrated, isAuthenticated]
  );

  const closeLoginModal = useCallback(() => {
    setShowLoginModal(false);
  }, []);

  return {
    isAllowed,
    showLoginModal,
    requireAuth,
    closeLoginModal,
  };
}
