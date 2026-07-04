import { useQuery } from "@tanstack/react-query";
import { adminDashboardApi } from "@/lib/api-client";

export function useAdminStats() {
  return useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => adminDashboardApi.getStats().then((r) => r.data),
  });
}

export function useWeeklyVelocity() {
  return useQuery({
    queryKey: ["admin-weekly-velocity"],
    queryFn: () => adminDashboardApi.getWeeklyVelocity().then((r) => r.data),
  });
}

export function useTopLocations() {
  return useQuery({
    queryKey: ["admin-top-locations"],
    queryFn: () => adminDashboardApi.getTopLocations().then((r) => r.data),
  });
}

export function useRecentEvents() {
  return useQuery({
    queryKey: ["admin-recent-events"],
    queryFn: () => adminDashboardApi.getRecentEvents().then((r) => r.data),
    refetchInterval: 30_000,
  });
}
