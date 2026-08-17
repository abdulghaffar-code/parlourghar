"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bookingsApi } from "@/lib/api-client";
import type { Booking } from "@/types";
import { useAuthStore } from "@/store/authStore";

export function useMyBookings() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery<Booking[]>({
    queryKey: ["bookings", "my"],
    queryFn: async () => {
      const { data } = await bookingsApi.myBookings();
      return data;
    },
    enabled: isAuthenticated,
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookingsApi.cancel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bookings", "my"] }),
    // The server rejects this if the booking already moved on (e.g. the
    // salon accepted it moments before the tap) — refetch immediately so
    // the card reflects its real state instead of the stale "Cancel
    // Request" view until the next reload.
    onError: () => qc.invalidateQueries({ queryKey: ["bookings", "my"] }),
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => bookingsApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bookings", "my"] }),
  });
}
