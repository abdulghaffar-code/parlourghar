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
  });
}

export function useUpdateBookingStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) =>
      merchantBookingsApi.updateStatus(id, status).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["merchant-bookings"] }),
  });
}
