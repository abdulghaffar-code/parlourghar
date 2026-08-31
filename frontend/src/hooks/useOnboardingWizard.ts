"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { onboardingApi } from "@/lib/api-client";
import { useOnboardingStore } from "@/store/onboardingStore";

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

export interface SubmitOnboardingPayload {
  step1: unknown;
  step2: unknown;
  step3: unknown;
}

/**
 * Registration is one page now (see app/parlour/onboarding/basic-info), but
 * the backend still expects it in the three saves it always did — this
 * fires all three in sequence behind a single submit, so the owner never
 * has to click through separate pages for each one.
 */
export function useSubmitOnboarding() {
  const router = useRouter();
  const qc = useQueryClient();
  const { setSalonId } = useOnboardingStore();

  return useMutation({
    mutationFn: async ({ step1, step2, step3 }: SubmitOnboardingPayload) => {
      const salon = await onboardingApi.saveStep1(step1).then((r) => r.data);
      setSalonId(salon.id);
      await onboardingApi.saveStep2(step2);
      return onboardingApi.saveStep3(step3).then((r) => r.data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["onboarding-progress"] });
      setTimeout(() => router.push("/parlour/onboarding/submitted"), 50);
    },
  });
}
