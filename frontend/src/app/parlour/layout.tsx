"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { SidebarNav } from "@/components/parlour/layout/SidebarNav";
import { TopBar } from "@/components/parlour/layout/TopBar";

const BASIC_INFO_ROUTE = "/parlour/onboarding/basic-info";

function Spinner() {
  return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-600 border-t-transparent" />
    </div>
  );
}

export default function ParlourDashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydration();
  const { user, isAuthenticated } = useAuthStore();

  const isOnboarding = pathname.startsWith("/parlour/onboarding");
  // Registration starts right inside onboarding Step 1, so — and only that
  // route — must stay reachable by anyone not signed in yet. Every other
  // /parlour/* route (dashboard pages and onboarding steps 2+) needs a real
  // salon-owner session, since Step 1 is what creates it.
  const isBasicInfoStep = pathname === BASIC_INFO_ROUTE;
  const isSalonOwner = isAuthenticated && user?.role === "SALON_OWNER";
  const roleAllowed = isBasicInfoStep ? !isAuthenticated || isSalonOwner : isSalonOwner;

  const approved = user?.onboardingStatus === "APPROVED";

  useEffect(() => {
    if (!hydrated || !roleAllowed) return;
    // Dashboard pages are locked until an admin approves the salon.
    if (!isOnboarding && !approved) {
      router.replace(
        user?.onboardingStatus === "PENDING_REVIEW"
          ? "/parlour/onboarding/submitted"
          : "/parlour/onboarding/basic-info"
      );
    }
  }, [hydrated, roleAllowed, isOnboarding, approved, user?.onboardingStatus, router]);

  useEffect(() => {
    if (!hydrated || roleAllowed) return;
    router.replace(
      isBasicInfoStep ? "/" : `/login?redirect_to=${encodeURIComponent(pathname)}`
    );
  }, [hydrated, roleAllowed, isBasicInfoStep, pathname, router]);

  if (!hydrated || !roleAllowed) return <Spinner />;

  // Onboarding renders with its own clean wizard chrome (no dashboard sidebar).
  if (isOnboarding) return <>{children}</>;

  // Avoid flashing the dashboard before the redirect above kicks in.
  if (!approved) return <Spinner />;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <SidebarNav />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
