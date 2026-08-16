"use client";
import { useQuery } from "@tanstack/react-query";
import { salonsApi } from "@/lib/api-client";
import type { Salon, Service, PaginatedResponse, SalonFilters, PublicStaff } from "@/types";

export function useFeaturedSalons() {
  return useQuery<Salon[]>({
    queryKey: ["salons", "featured"],
    queryFn: async () => {
      const { data } = await salonsApi.featured();
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useSalons(filters: SalonFilters = {}) {
  return useQuery<PaginatedResponse<Salon>>({
    queryKey: ["salons", filters],
    queryFn: async () => {
      const { data } = await salonsApi.list(filters as Record<string, unknown>);
      return data;
    },
    // Each card shows a live view count that increments server-side on
    // every salon-detail visit (see useSalonBySlug) — a stale cached list
    // here would keep showing the pre-visit number for up to 2 minutes
    // after someone comes back from viewing a salon.
    staleTime: 0,
  });
}

export function useSalonBySlug(slug: string) {
  return useQuery<Salon>({
    queryKey: ["salon", slug],
    queryFn: async () => {
      const { data } = await salonsApi.bySlug(slug);
      return data;
    },
    enabled: !!slug,
    // Overrides the app-wide 5-minute default: this fetch is also what
    // increments the salon's page-view counter server-side, so serving a
    // cached response (as "fresh" data normally would for 5 minutes) would
    // silently skip counting real repeat visits within that window.
    staleTime: 0,
  });
}

export function useSalonServices(salonId: string) {
  return useQuery<Service[]>({
    queryKey: ["salon-services", salonId],
    queryFn: async () => {
      const { data } = await salonsApi.services(salonId);
      return data;
    },
    enabled: !!salonId,
    // This gates the entire booking flow — a stale/failed cache entry from
    // an earlier open of the same salon's modal (app-wide default is
    // refetchOnMount: false, retry: 1) would otherwise silently show
    // "No services available" forever instead of trying again. Always
    // re-fetch fresh when the modal opens, and give transient failures a
    // couple of extra tries before giving up.
    staleTime: 0,
    refetchOnMount: "always",
    retry: 2,
  });
}

export function useSalonStaff(salonId: string) {
  return useQuery<PublicStaff[]>({
    queryKey: ["salon-staff", salonId],
    queryFn: async () => {
      const { data } = await salonsApi.staff(salonId);
      return data;
    },
    enabled: !!salonId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useSalonReviews(salonId: string) {
  return useQuery({
    queryKey: ["salon-reviews", salonId],
    queryFn: async () => {
      const { data } = await salonsApi.reviews(salonId);
      return data;
    },
    enabled: !!salonId,
    // Most visitors on a salon page are anonymous (no socket connection for
    // the live review:moderated push), so poll as a fallback — an
    // admin-hidden/deleted review should disappear here within seconds, not
    // only on next visit.
    staleTime: 0,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });
}
