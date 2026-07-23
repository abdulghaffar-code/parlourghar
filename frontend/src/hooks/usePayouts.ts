"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { payoutsApi } from "@/lib/api-client";

export function usePayoutSettings() {
  return useQuery({
    queryKey: ["payout-settings"],
    queryFn: () => payoutsApi.getSettings().then((r) => r.data),
  });
}

export function useUpdatePayoutSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => payoutsApi.updateSettings(data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["payout-settings"] }),
  });
}

export function usePlatformAlerts() {
  return useQuery({
    queryKey: ["platform-alerts"],
    queryFn: () => payoutsApi.getAlerts().then((r) => r.data),
    refetchInterval: 60_000,
  });
}

export function useMarkAlertsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => payoutsApi.markAlertsRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["platform-alerts"] }),
  });
}

export function useEmergencyShutdown() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (value: boolean) => payoutsApi.toggleEmergencyShutdown(value).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payout-settings"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });
}
