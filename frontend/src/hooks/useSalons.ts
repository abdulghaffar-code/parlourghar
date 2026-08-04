"use client";
import { useQuery } from "@tanstack/react-query";
import { salonsApi } from "@/lib/api-client";
import type { Salon, Service, PaginatedResponse, SalonFilters } from "@/types";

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
    staleTime: 2 * 60 * 1000,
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
  });
}
