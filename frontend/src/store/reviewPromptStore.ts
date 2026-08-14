import { create } from "zustand";

export interface ReviewPromptTarget {
  bookingId: string;
  salonId: string;
  salonName: string;
  salonSlug: string;
}

interface ReviewPromptStore {
  /** The completed booking currently prompting the client for a review, if any. */
  target: ReviewPromptTarget | null;
  open: (target: ReviewPromptTarget) => void;
  close: () => void;
}

/**
 * Drives the "How was your visit?" review popup — opened live by the socket
 * bridge (useSocket → booking:status, status COMPLETED) the moment a parlour
 * marks a booking as arrived/completed.
 */
export const useReviewPromptStore = create<ReviewPromptStore>((set) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
}));
