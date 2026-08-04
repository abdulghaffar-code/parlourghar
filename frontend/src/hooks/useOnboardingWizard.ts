"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { onboardingApi } from "@/lib/api-client";
import { useOnboardingStore } from "@/store/onboardingStore";

const STEPS = [
  "/parlour/onboarding/basic-info",
  "/parlour/onboarding/portfolio",
  "/parlour/onboarding/working-hours",
];

/**
 * Fetches the owner's saved onboarding draft from the DB. Gated with `enabled`
 * because the endpoint requires a SALON_OWNER session — firing it anonymously
 * would 401 and bounce the user to /login.
 */
export function useOnboardingProgress(enabled = true) {
  return useQuery({
    queryKey: ["onboarding-progress"],
    queryFn: () => onboardingApi.getProgress().then((r) => r.data),
    retry: false,
    enabled,
    // Background draft sync — the wizard works fine without it, so don't
    // surface a "Couldn't load data" toast if the fetch hiccups.
    meta: { silent: true },
  });
}

export function useOnboardingStep1() {
  const router = useRouter();
  const qc = useQueryClient();
  const { setSalonId, setCurrentStep } = useOnboardingStore();

  return useMutation({
    mutationFn: (data: unknown) => onboardingApi.saveStep1(data).then((r) => r.data),
    onSuccess: (data) => {
      setSalonId(data.id);
      setCurrentStep(2);
      qc.invalidateQueries({ queryKey: ["onboarding-progress"] });
      setTimeout(() => router.push(STEPS[1]), 50);
    },
  });
}

export function useOnboardingStep2() {
  const router = useRouter();
  const qc = useQueryClient();
  const { setCurrentStep } = useOnboardingStore();

  return useMutation({
    mutationFn: (data: unknown) => onboardingApi.saveStep2(data).then((r) => r.data),
    onSuccess: () => {
      setCurrentStep(3);
      qc.invalidateQueries({ queryKey: ["onboarding-progress"] });
      setTimeout(() => router.push(STEPS[2]), 50);
    },
  });
}

export function useOnboardingStep3() {
  const router = useRouter();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (data: unknown) => onboardingApi.saveStep3(data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["onboarding-progress"] });
      setTimeout(() => router.push("/parlour/onboarding/submitted"), 50);
    },
  });
}
