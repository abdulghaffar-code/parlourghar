import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { approvalsApi } from "@/lib/api-client";

export function useApprovalQueue() {
  return useQuery({
    queryKey: ["admin-approvals"],
    queryFn: () => approvalsApi.listPending().then((r) => r.data),
  });
}

export function useApplicantDetailBySlug(slug: string) {
  return useQuery({
    queryKey: ["admin-approval", slug],
    queryFn: () => approvalsApi.getOneBySlug(slug).then((r) => r.data),
    enabled: !!slug,
  });
}

export function useApproveApplicant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => approvalsApi.approve(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-approvals"] });
      qc.invalidateQueries({ queryKey: ["admin-approval"] });
    },
  });
}

export function useRejectApplicant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => approvalsApi.reject(id, note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-approvals"] });
      qc.invalidateQueries({ queryKey: ["admin-approval"] });
    },
  });
}
