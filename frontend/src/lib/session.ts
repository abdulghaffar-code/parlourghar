import { useOnboardingStore } from "@/store/onboardingStore";
import { useBookingStore } from "@/store/bookingStore";
import { useNotificationStore } from "@/store/notificationStore";
import { useReviewPromptStore } from "@/store/reviewPromptStore";

/**
 * Wipes every piece of client-side state that is scoped to "whoever is
 * currently signed in" — onboarding drafts (business info + uploaded
 * portfolio images), the booking cart, and in-app notifications.
 *
 * Without this, these Zustand stores (some persisted to localStorage) are
 * scoped to the *browser*, not the *account*: signing out of one account and
 * into another in the same browser would otherwise show the previous
 * account's in-progress salon registration, uploaded photos, or cart to the
 * new user. Call this on every session boundary — login, register, logout,
 * and forced re-auth after a session/token expiry.
 *
 * The review-prompt store is a deliberate exception: only its active popup
 * (closeSilently) is cleared here, never dismissedBookingIds. Booking ids
 * are globally unique, so a leftover entry can never match a different
 * account's booking — there was nothing to leak — but wiping it on every
 * logout WAS wiping a client's own "Maybe Later" choices, so the same
 * booking prompted them again every time they simply logged back in.
 */
export function resetUserScopedState() {
  useOnboardingStore.getState().reset();
  useBookingStore.getState().clear();
  useNotificationStore.getState().clear();
  useReviewPromptStore.getState().closeSilently();
}
