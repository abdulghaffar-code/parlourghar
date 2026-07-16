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
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => bookingsApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bookings", "my"] }),
  });
}
