"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";

/**
 * Rendered on the "Application Under Review" page. Once the admin approves the
 * salon, this page stops being relevant — send the owner straight to their
 * dashboard. Re-checks whenever the profile changes, so an approval made on
 * the admin side takes effect without a manual reload (the profile is also
 * re-synced from the server on every page load via UserSync).
 */
export function ApprovalRedirect() {
  const router = useRouter();
  const hydrated = useHydration();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!hydrated || user?.role !== "SALON_OWNER") return;
    if (user.onboardingStatus === "APPROVED") {
      router.replace("/parlour/dashboard");
    }
  }, [hydrated, user, router]);

  return null;
}
