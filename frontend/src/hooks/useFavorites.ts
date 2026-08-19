"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { favoritesApi } from "@/lib/api-client";
import type { Favorite, Salon, Stylist } from "@/types";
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

interface AddFavoriteInput {
  salonId?: string;
  stylistId?: string;
  // Full records for the optimistic entry below — optional, but without one
  // the Favorites page (and its salon card) has nothing to render but an id
  // until the real response comes back, and previously crashed outright
  // trying to read fields (tags.length, rating, address…) off a bare
  // { id } placeholder. Not sent to the server — favoritesApi.add only
  // takes the ids.
  salon?: Salon;
  stylist?: Stylist;
}

export function useAddFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AddFavoriteInput) =>
      favoritesApi.add({ salonId: body.salonId, stylistId: body.stylistId }),
    // The heart icon needs to fill in the instant it's tapped, not after a
    // round trip — add a placeholder favorite to the cache immediately and
    // only fall back to the server's real record once the request settles.
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: ["favorites"] });
      const previous = qc.getQueryData<Favorite[]>(["favorites"]);
      const optimistic: Favorite = {
        id: `optimistic-${body.salonId ?? body.stylistId}`,
        clientId: "",
        salon: body.salon,
        stylist: body.stylist,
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
