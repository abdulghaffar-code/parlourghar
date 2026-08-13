"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { staffApi } from "@/lib/api-client";

export function useStaffList() {
  return useQuery({
    queryKey: ["staff"],
    queryFn: () => staffApi.list().then((r) => r.data),
  });
}

export function useStaffSchedule(date?: string) {
  return useQuery({
    queryKey: ["staff-schedule", date],
    queryFn: () => staffApi.getSchedule(date).then((r) => r.data),
    refetchInterval: 30_000,
  });
}

export function useCreateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => staffApi.create(data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff"] });
      qc.invalidateQueries({ queryKey: ["salon-completeness"] });
    },
  });
}

export function useUpdateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) =>
      staffApi.update(id, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["staff"] }),
  });
}

export function useDeleteStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => staffApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff"] });
      // Removing the last staff member can flip the salon back to
      // incomplete (hidden from clients) — recheck right away.
      qc.invalidateQueries({ queryKey: ["salon-completeness"] });
    },
  });
}
