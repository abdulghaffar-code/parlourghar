"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { Stepper } from "@/components/parlour/layout/Stepper";

// Maps the URL itself to a step number, so the stepper always reflects the
// page you're actually looking at — never a stale value left over from a
// previous session (e.g. after using the browser's Back button).
const STEP_ROUTES = [
  "/parlour/onboarding/basic-info",
  "/parlour/onboarding/verification",
  "/parlour/onboarding/portfolio",
  "/parlour/onboarding/working-hours",
];

const BASIC_INFO_ROUTE = STEP_ROUTES[0];

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydration();
  const { user, isAuthenticated } = useAuthStore();

  const stepFromRoute = STEP_ROUTES.indexOf(pathname) + 1; // 0 if not found (e.g. /submitted)
  const currentStep = stepFromRoute > 0 ? stepFromRoute : STEP_ROUTES.length;
  const isBasicInfoStep = pathname === BASIC_INFO_ROUTE;
  const isSalonOwner = isAuthenticated && user?.role === "SALON_OWNER";
  // Registration starts right inside Step 1, so it alone stays open to anyone
  // not signed in yet. Someone signed in under a different role gets bounced.
  // Steps 2+ need a real salon-owner session, since Step 1 creates it.
  const allowed = isBasicInfoStep ? !isAuthenticated || isSalonOwner : isSalonOwner;

  useEffect(() => {
    if (!hydrated || allowed) return;
    if (isBasicInfoStep) {
      router.replace("/"); // logged in as the wrong role — send them home
    } else {
      router.replace(`/login?redirect_to=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, allowed, isBasicInfoStep, pathname, router]);

  if (!hydrated || !allowed) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="border-b bg-white px-8 py-4 flex items-center justify-between">
        <Link href="/" className="text-2xl font-extrabold text-brand-magenta-500">
          ParlourGhar
        </Link>
        <div className="flex items-center gap-6">
          <Link href="/support" className="text-sm text-gray-500 hover:text-gray-700">Help</Link>
          <Link href="/support" className="text-sm text-gray-500 hover:text-gray-700">Support</Link>
          <button className="rounded-xl bg-brand-purple-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-purple-700 transition-colors">
            Save Progress
          </button>
        </div>
      </header>

      {/* Stepper */}
      <Stepper currentStep={currentStep} />

      {/* Page content */}
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>

      {/* Footer */}
      <footer className="border-t bg-white py-5 px-8 flex items-center justify-between mt-12">
        <span className="text-sm font-bold text-gray-700">ParlourGhar</span>
        <div className="flex items-center gap-6 text-xs text-gray-400">
          <Link href="#">Privacy Policy</Link>
          <Link href="#">Terms of Service</Link>
          <Link href="#">Legal Notices</Link>
          <span>© 2024 ParlourGhar. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
