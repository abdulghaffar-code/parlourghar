"use client";
import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api-client";

export interface SalonCompleteness {
  location: boolean;
  media: boolean;
  services: boolean;
  staff: boolean;
  isComplete: boolean;
}

/**
 * Drives the Parlour Panel's "complete your profile" banner + reminder.
 * Polled (not just fetched once) so the banner clears itself shortly after
 * the owner adds the missing piece on another page, without needing every
 * services/staff/media/location mutation in the app to remember to
 * invalidate this one query.
 */
export function useSalonCompleteness() {
  return useQuery<SalonCompleteness>({
    queryKey: ["salon-completeness"],
    queryFn: () => dashboardApi.getCompleteness().then((r) => r.data),
    refetchInterval: 15_000,
  });
}
