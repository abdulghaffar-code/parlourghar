import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminClientsApi } from "@/lib/api-client";

export function useAdminClients(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ["admin-clients", params],
    queryFn: () => adminClientsApi.list(params).then((r) => r.data),
  });
}

export function useClientDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin-client-detail", id],
    queryFn: () => adminClientsApi.detail(id!).then((r) => r.data),
    enabled: !!id,
  });
}

export function useSuspendClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminClientsApi.suspend(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-clients"] }),
  });
}

export function useReactivateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminClientsApi.reactivate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-clients"] }),
  });
}
