import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { disputesApi } from "@/lib/api-client";

export function useDisputes() {
  return useQuery({
    queryKey: ["admin-disputes"],
    queryFn: () => disputesApi.list().then((r) => r.data),
    refetchInterval: 15_000,
  });
}

export function useDisputeDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin-dispute", id],
    queryFn: () => disputesApi.getOne(id!).then((r) => r.data),
    enabled: !!id,
    refetchInterval: 8_000,
  });
}

export function useAddDisputeMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, message, senderType }: { id: string; message: string; senderType: string }) =>
      disputesApi.addMessage(id, message, senderType),
    onSuccess: (_, { id }) => qc.invalidateQueries({ queryKey: ["admin-dispute", id] }),
  });
}

export function useResolveDispute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "RESOLVED_PAID" | "RESOLVED_REFUNDED" }) =>
      disputesApi.resolve(id, action),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-disputes"] });
      qc.invalidateQueries({ queryKey: ["admin-dispute"] });
    },
  });
}
