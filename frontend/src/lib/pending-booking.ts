/**
 * Carries a booking wizard's finished selections across the redirect to
 * /complete-profile when a Google sign-in (no phone number on file) tries
 * to submit — without this, the wizard's step/service/date/slot state is
 * lost the moment the page navigates away, forcing the client to redo all
 * 3 steps after adding their number. BookingWizard saves this right before
 * redirecting; complete-profile submits it directly once the number is
 * saved, so the booking actually goes through instead of just landing back
 * on an empty wizard.
 *
 * sessionStorage (not localStorage) — this is a short-lived handoff for the
 * current tab's in-progress booking, not something that should survive
 * across browser sessions or leak into a different one.
 */

export interface PendingBookingPayload {
  salonId: string;
  serviceIds: string[];
  stylistId?: string;
  slotTime: string; // ISO
  notes: string;
  groupId?: string;
}

export interface PendingBooking {
  salonSlug: string;
  salonName: string;
  bookings: PendingBookingPayload[];
}

const KEY = "pg_pending_booking";

export function savePendingBooking(data: PendingBooking) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // sessionStorage unavailable (private mode, etc.) — the client just
    // redoes the wizard after adding their number, same as before this fix.
  }
}

export function getPendingBooking(): PendingBooking | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PendingBooking) : null;
  } catch {
    return null;
  }
}

export function clearPendingBooking() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // no-op
  }
}
