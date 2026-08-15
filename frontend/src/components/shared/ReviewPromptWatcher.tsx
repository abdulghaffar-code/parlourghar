"use client";
import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { bookingsApi, reviewsApi } from "@/lib/api-client";
import { useReviewPromptStore } from "@/store/reviewPromptStore";
import type { Booking } from "@/types";

interface MyReviewLite {
  salonId: string;
  bookingId: string | null;
}

/**
 * Catch-up for the review popup. useSocket.ts already opens it live the
 * instant a booking is marked completed, but that only works if the
 * client's browser is actively connected at that exact moment — if the tab
 * was closed, backgrounded, or the socket had briefly dropped, the prompt
 * would otherwise never show at all. This runs on every load instead: any
 * completed booking with no review yet (and not previously dismissed) opens
 * the same popup, so it always eventually gets asked.
 */
export function ReviewPromptWatcher() {
  const hydrated = useHydration();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const target = useReviewPromptStore((s) => s.target);
  const open = useReviewPromptStore((s) => s.open);
  const dismissedIds = useReviewPromptStore((s) => s.dismissedBookingIds);

  const { data: bookings } = useQuery<Booking[]>({
    queryKey: ["bookings", "my"],
    queryFn: () => bookingsApi.myBookings().then((r) => r.data),
    enabled: hydrated && isAuthenticated,
  });

  const { data: myReviews } = useQuery<MyReviewLite[]>({
    queryKey: ["my-reviews"],
    queryFn: () => reviewsApi.my().then((r) => r.data),
    enabled: hydrated && isAuthenticated,
  });

  // Most recently completed booking that's neither reviewed nor dismissed.
  // Reviews are scoped per booking (not per salon), so a client who already
  // reviewed an earlier visit still gets prompted again after a new one.
  const candidate = useMemo(() => {
    if (!bookings) return null;
    const reviewedBookingIds = new Set((myReviews ?? []).map((r) => r.bookingId).filter(Boolean));
    const eligible = bookings
      .filter((b) => b.status === "COMPLETED" && b.salon && !reviewedBookingIds.has(b.id))
      .filter((b) => !dismissedIds.includes(b.id))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return eligible[0] ?? null;
  }, [bookings, myReviews, dismissedIds]);

  useEffect(() => {
    if (target || !candidate || !candidate.salon) return;
    open({
      bookingId: candidate.id,
      salonId: candidate.salon.id,
      salonName: candidate.salon.name,
      salonSlug: candidate.salon.slug,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidate, target]);

  return null;
}
