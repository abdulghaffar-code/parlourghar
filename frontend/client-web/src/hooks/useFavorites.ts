"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { favoritesApi } from "@/lib/api-client";
import type { Favorite } from "@/types";
import { useAuthStore } from "@/store/authStore";

export function useFavorites() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return useQuery<Favorite[]>({
    queryKey: ["favorites"],
    queryFn: async () => {
      const { data } = await favoritesApi.list();
      return data;
    },
    enabled: isAuthenticated,
  });
}

export function useAddFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { salonId?: string; stylistId?: string }) =>
      favoritesApi.add(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
  });
}

export function useRemoveFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => favoritesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
  });
}
