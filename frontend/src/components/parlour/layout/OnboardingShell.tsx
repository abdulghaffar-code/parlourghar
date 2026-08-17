"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useHydration } from "@/hooks/useHydration";
import { useOnboardingProgress } from "@/hooks/useOnboardingWizard";
import { Stepper } from "@/components/parlour/layout/Stepper";

// Maps the URL itself to a step number, so the stepper always reflects the
// page you're actually looking at — never a stale value left over from a
// previous session (e.g. after using the browser's Back button).
const STEP_ROUTES = [
  "/parlour/onboarding/basic-info",
  "/parlour/onboarding/portfolio",
  "/parlour/onboarding/working-hours",
];

const BASIC_INFO_ROUTE = STEP_ROUTES[0];

export function OnboardingShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydration();
  const { user, isAuthenticated } = useAuthStore();

  const stepFromRoute = STEP_ROUTES.indexOf(pathname) + 1; // 0 if not found (e.g. /submitted)
  const isStepRoute = stepFromRoute > 0; // false on /submitted and other non-step pages
  const currentStep = stepFromRoute > 0 ? stepFromRoute : STEP_ROUTES.length;
  const isBasicInfoStep = pathname === BASIC_INFO_ROUTE;
  const isSalonOwner = isAuthenticated && user?.role === "SALON_OWNER";
  // Registration starts right inside Step 1, so it alone stays open to anyone
  // not signed in yet. Someone signed in under a different role gets bounced.
  // Steps 2+ need a real salon-owner session, since Step 1 creates it.
  const allowed = isBasicInfoStep ? !isAuthenticated || isSalonOwner : isSalonOwner;

  // Hydrate the wizard from the DB (source of truth) so a saved draft shows up
  // even on a fresh browser/device. Only fields that are still empty locally
  // get filled in, so an unsaved in-progress draft is never overwritten.
  const { data: progress, isSuccess } = useOnboardingProgress(hydrated && isSalonOwner);
  const dbSyncedRef = useRef(false);

  useEffect(() => {
    if (!isSuccess || !progress || dbSyncedRef.current) return;
    dbSyncedRef.current = true;
    const s = useOnboardingStore.getState();
    useOnboardingStore.setState({
      salonId: progress.id ?? s.salonId,
      currentStep: progress.onboardingStep ?? s.currentStep,
      basicInfo: {
        name: s.basicInfo.name || progress.name || "",
        area: s.basicInfo.area || progress.area || "",
        ownerName: s.basicInfo.ownerName || progress.ownerName || "",
        address: s.basicInfo.address || progress.address || "",
        whatsapp: s.basicInfo.whatsapp || progress.whatsapp || "",
        contactEmail: s.basicInfo.contactEmail || progress.contactEmail || "",
        // 0 is Prisma's unset default (never a real salon coordinate), so
        // treat it the same as "no pin yet" rather than seeding the picker
        // with a null-island location.
        lat: s.basicInfo.lat || progress.lat || undefined,
        lng: s.basicInfo.lng || progress.lng || undefined,
      },
      portfolioImages: s.portfolioImages.length ? s.portfolioImages : progress.portfolioImages ?? [],
      brandAssets: {
        coverBannerUrl: s.brandAssets.coverBannerUrl || progress.coverBannerUrl || "",
        logoUrl: s.brandAssets.logoUrl || progress.logoUrl || "",
        videoTourUrl: s.brandAssets.videoTourUrl || progress.videoTourUrl || "",
        about: s.brandAssets.about || progress.about || "",
      },
      workingHours: s.workingHours.length ? s.workingHours : progress.workingHours ?? [],
      amenities: s.amenities.length ? s.amenities : progress.amenities ?? [],
      hasBackupGenerator: s.hasBackupGenerator || progress.hasBackupGenerator || false,
      generatorType: s.generatorType || progress.generatorType || "",
    });
  }, [isSuccess, progress]);
  useEffect(() => {
    if (!hydrated || allowed) return;
    // Not signed in at all (includes just having logged out — LogoutButton's
    // own window.location.href="/" is already racing to the same place, so
    // matching its target here means whichever "wins" looks identical to the
    // user instead of flashing a stray /login?redirect_to=... on the way).
    // Only an authenticated-but-wrong-role visitor gets bounced to login.
    if (isBasicInfoStep || !isAuthenticated) {
      router.replace("/");
    } else {
      router.replace(`/login?redirect_to=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, allowed, isBasicInfoStep, isAuthenticated, pathname, router]);

  if (!hydrated || !allowed) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-purple-50/40 via-gray-50 to-gray-50">
      {/* Top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-white/90 px-4 py-4 shadow-sm backdrop-blur-md sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-brand-magenta-500 sm:text-2xl">
          <Image src="/logo/icon.png" alt="Findparlour" width={32} height={32} className="h-8 w-8 object-contain" />
          Findparlour
        </Link>
        <div className="flex items-center gap-2 sm:gap-6">
          {isStepRoute && (
            <button
              type="button"
              onClick={() =>
                // Notify the active step to persist its current form data to the
                // onboarding store (which survives refreshes + session restarts).
                window.dispatchEvent(new CustomEvent("pg:save-progress"))
              }
              className="inline-flex items-center gap-2 rounded-xl bg-brand-purple-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-purple-700 sm:px-5"
            >
              <Save className="h-4 w-4" />
              <span className="hidden sm:inline">Save Progress</span>
            </button>
          )}
        </div>
      </header>

      {/* Stepper */}
      <Stepper currentStep={currentStep} />

      {/* Page content */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>

      {/* Footer */}
      <footer className="mt-12 flex flex-col items-center gap-3 border-t bg-white px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span className="text-sm font-bold text-gray-700">Findparlour</span>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 text-xs text-gray-400">
          <Link href="#">Privacy Policy</Link>
          <Link href="#">Terms of Service</Link>
          <Link href="#">Legal Notices</Link>
          <span>© 2024 Findparlour. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
