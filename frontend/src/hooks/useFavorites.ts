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
    // The heart icon needs to fill in the instant it's tapped, not after a
    // round trip — add a placeholder favorite to the cache immediately and
    // only fall back to the server's real record once the request settles.
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: ["favorites"] });
      const previous = qc.getQueryData<Favorite[]>(["favorites"]);
      const optimistic: Favorite = {
        id: `optimistic-${body.salonId ?? body.stylistId}`,
        clientId: "",
        salon: body.salonId ? ({ id: body.salonId } as Favorite["salon"]) : undefined,
        stylist: body.stylistId ? ({ id: body.stylistId } as Favorite["stylist"]) : undefined,
      };
      qc.setQueryData<Favorite[]>(["favorites"], (old) => [...(old ?? []), optimistic]);
      return { previous };
    },
    onError: (_err, _body, context) => {
      if (context?.previous) qc.setQueryData(["favorites"], context.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
  });
}

export function useRemoveFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => favoritesApi.remove(id),
    // Same reasoning as useAddFavorite — unfill the heart immediately.
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["favorites"] });
      const previous = qc.getQueryData<Favorite[]>(["favorites"]);
      qc.setQueryData<Favorite[]>(["favorites"], (old) => (old ?? []).filter((f) => f.id !== id));
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) qc.setQueryData(["favorites"], context.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
  });
}
