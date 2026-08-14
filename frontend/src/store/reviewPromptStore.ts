import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ReviewPromptTarget {
  bookingId: string;
  salonId: string;
  salonName: string;
  salonSlug: string;
}

interface ReviewPromptStore {
  /** The completed booking currently prompting the client for a review, if any. */
  target: ReviewPromptTarget | null;
  /** Bookings the client explicitly dismissed ("Maybe Later"/X) — the catch-up
   * watcher (ReviewPromptWatcher) won't re-open the popup for these on the
   * next page load, even though they're still technically unreviewed. */
  dismissedBookingIds: string[];
  open: (target: ReviewPromptTarget) => void;
  /** Closes the popup. If it was closed without submitting a review, marks
   * the booking dismissed so the catch-up watcher doesn't immediately
   * re-open it on the next load. */
  close: () => void;
  /** Wipes all state — called on login/logout via resetUserScopedState() so
   * one account's dismissed prompts never affect the next account on a
   * shared browser. */
  reset: () => void;
}

/**
 * Drives the "How was your visit?" review popup. Opened two ways:
 *  1. Live, by the socket bridge (useSocket → booking:status, COMPLETED) the
 *     moment a parlour marks a booking arrived/completed.
 *  2. As a catch-up, by ReviewPromptWatcher on page load — covers the client
 *     not being connected at the exact moment #1 would have fired.
 *
 * dismissedBookingIds is persisted so "Maybe Later" sticks across reloads;
 * skipHydration + the deferred rehydrate() call in app/providers.tsx avoid
 * an SSR/client hydration mismatch, matching the other persisted stores.
 */
export const useReviewPromptStore = create<ReviewPromptStore>()(
  persist(
    (set, get) => ({
      target: null,
      dismissedBookingIds: [],
      open: (target) => set({ target }),
      close: () => {
        const { target } = get();
        set((s) => ({
          target: null,
          dismissedBookingIds: target ? [...s.dismissedBookingIds, target.bookingId] : s.dismissedBookingIds,
        }));
      },
      reset: () => set({ target: null, dismissedBookingIds: [] }),
    }),
    {
      name: "parlourghar-review-prompts",
      skipHydration: true,
      partialize: (s) => ({ dismissedBookingIds: s.dismissedBookingIds }),
    }
  )
);
