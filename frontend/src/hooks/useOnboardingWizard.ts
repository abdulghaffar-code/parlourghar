"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { onboardingApi } from "@/lib/api-client";
import { useOnboardingStore } from "@/store/onboardingStore";

const STEPS = [
  "/parlour/onboarding/basic-info",
  "/parlour/onboarding/verification",
  "/parlour/onboarding/portfolio",
  "/parlour/onboarding/working-hours",
];

export function useOnboardingProgress() {
  return useQuery({
    queryKey: ["onboarding-progress"],
    queryFn: () => onboardingApi.getProgress().then((r) => r.data),
    retry: false,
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
      router.push(STEPS[1]);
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
      router.push(STEPS[2]);
    },
  });
}

export function useOnboardingStep3() {
  const router = useRouter();
  const qc = useQueryClient();
  const { setCurrentStep } = useOnboardingStore();

  return useMutation({
    mutationFn: (data: unknown) => onboardingApi.saveStep3(data).then((r) => r.data),
    onSuccess: () => {
      setCurrentStep(4);
      qc.invalidateQueries({ queryKey: ["onboarding-progress"] });
      router.push(STEPS[3]);
    },
  });
}

export function useOnboardingStep4() {
  const router = useRouter();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (data: unknown) => onboardingApi.saveStep4(data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["onboarding-progress"] });
      router.push("/parlour/onboarding/submitted");
    },
  });
}
