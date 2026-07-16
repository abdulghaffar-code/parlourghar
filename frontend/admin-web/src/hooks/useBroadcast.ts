import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { broadcastsApi } from "@/lib/api-client";

export function useBroadcasts() {
  return useQuery({
    queryKey: ["admin-broadcasts"],
    queryFn: () => broadcastsApi.list().then((r) => r.data),
  });
}

export function useSendBroadcast() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => broadcastsApi.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-broadcasts"] }),
  });
}
