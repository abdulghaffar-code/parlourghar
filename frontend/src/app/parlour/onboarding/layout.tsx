import { OnboardingShell } from "@/components/parlour/layout/OnboardingShell";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <OnboardingShell>{children}</OnboardingShell>;
}
