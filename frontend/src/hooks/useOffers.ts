"use client";
import { useQuery } from "@tanstack/react-query";
import { offersApi } from "@/lib/api-client";
import type { Offer } from "@/types";

export function useOffers() {
  return useQuery<Offer[]>({
    queryKey: ["offers"],
    queryFn: async () => {
      const { data } = await offersApi.list();
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
