import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { merchantsApi } from "@/lib/api-client";

export function useMerchants(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ["admin-merchants", params],
    queryFn: () => merchantsApi.list(params).then((r) => r.data),
  });
}

export function useSuspendMerchant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => merchantsApi.suspend(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-merchants"] }),
  });
}

export function useFlagMerchant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      merchantsApi.flag(id, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-merchants"] }),
  });
}

export function useReleaseFlagMerchant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => merchantsApi.releaseFlag(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-merchants"] }),
  });
}

export function useUpdateCommission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, rate }: { id: string; rate: number }) =>
      merchantsApi.updateCommission(id, rate),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-merchants"] }),
  });
}
