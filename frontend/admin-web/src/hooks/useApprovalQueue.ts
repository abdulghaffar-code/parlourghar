import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { approvalsApi } from "@/lib/api-client";

export function useApprovalQueue() {
  return useQuery({
    queryKey: ["admin-approvals"],
    queryFn: () => approvalsApi.listPending().then((r) => r.data),
  });
}

export function useApplicantDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin-approval", id],
    queryFn: () => approvalsApi.getOne(id!).then((r) => r.data),
    enabled: !!id,
  });
}

export function useApproveApplicant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => approvalsApi.approve(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-approvals"] }),
  });
}

export function useRejectApplicant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => approvalsApi.reject(id, note),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-approvals"] }),
  });
}
