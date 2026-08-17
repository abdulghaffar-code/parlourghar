"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { merchantBookingsApi } from "@/lib/api-client";
import type { BookingStatus } from "@/types";

export function useMerchantBookings(status?: BookingStatus | "ALL") {
  return useQuery({
    queryKey: ["merchant-bookings", status],
    queryFn: () =>
      merchantBookingsApi
        .list(status && status !== "ALL" ? { status } : undefined)
        .then((r) => r.data),
    // The socket bridge (useSocket → booking:new/booking:status) already
    // invalidates this the instant something changes, but a parlour
    // watching this page live must never depend on that alone (a missed/
    // reconnecting socket shouldn't mean "refresh the page to see it") —
    // so this also polls, and catches up the moment the tab regains focus.
    staleTime: 0,
    refetchInterval: 20_000,
    refetchOnWindowFocus: true,
  });
}

export function useUpdateBookingStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) =>
      merchantBookingsApi.updateStatus(id, status).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["merchant-bookings"] }),
    // The server rejects this if the booking already moved on (e.g. the
    // client cancelled it first) — refetch immediately instead of leaving
    // the stale, still-actionable-looking card up until the next poll.
    onError: () => qc.invalidateQueries({ queryKey: ["merchant-bookings"] }),
  });
}
