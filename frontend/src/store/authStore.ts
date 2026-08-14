import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { User } from "@/types";
import { resetUserScopedState } from "@/lib/session";

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  setAuth: (user: User) => void;
  /** Restores an already-existing session (e.g. on app boot, from a still-
   * valid refresh-token cookie) — unlike setAuth, does NOT reset the cart/
   * notifications/etc, since this is the same account continuing, not a
   * fresh sign-in. */
  restoreSession: (user: User) => void;
  clearAuth: () => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,

      setAuth: (user) => {
        // Tokens are NOT stored here anymore — they live in httpOnly cookies
        // (pg_access_token / pg_refresh_token) set by the API, so JavaScript
        // (and XSS payloads) can never read them. This object is just a cache
        // of the signed-in user for fast rendering.
        // A fresh sign-in must never carry over another account's locally-cached
        // draft state (onboarding progress, uploaded portfolio images, booking
        // cart, notifications).
        resetUserScopedState();
        set({ user, isAuthenticated: true });
      },

      restoreSession: (user) => set({ user, isAuthenticated: true }),

      clearAuth: () => {
        // Don't leave account-scoped data behind for the next person on a
        // shared/public computer.
        resetUserScopedState();
        set({ user: null, isAuthenticated: false });
      },

      updateUser: (partial) =>
        set((s) => ({ user: s.user ? { ...s.user, ...partial } : null })),
    }),
    {
      // v2: v1 persisted access/refresh tokens in sessionStorage. The tokens
      // now live in httpOnly cookies, so the storage name is bumped to force
      // old token-bearing sessions to be discarded (users sign in again).
      name: "parlourghar-auth-v2",
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true
    }
  )
);
