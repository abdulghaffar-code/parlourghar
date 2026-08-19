"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { SidebarNav } from "@/components/parlour/layout/SidebarNav";
import { TopBar } from "@/components/parlour/layout/TopBar";
import { ProfileCompletenessAlert } from "@/components/parlour/layout/ProfileCompletenessAlert";

const BASIC_INFO_ROUTE = "/parlour/onboarding/basic-info";

function Spinner() {
  return (
    <div className="flex h-screen items-center justify-center bg-gradient-to-br from-brand-cream-100 via-brand-cream-200 to-brand-purple-50/60">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-500 border-t-transparent" />
    </div>
  );
}

const SECTION_TITLES: Record<string, string> = {
  "/parlour/dashboard": "Dashboard",
  "/parlour/bookings": "Bookings",
  "/parlour/clients": "Clients",
  "/parlour/services": "Services",
  "/parlour/staff": "Staff",
  "/parlour/reviews": "Reviews",
  "/parlour/media": "Media Gallery",
  "/parlour/notifications": "Notifications",
  "/parlour/profile": "My Profile",
  "/parlour/settings": "Settings",
};

export function ParlourShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydration();
  const { user, isAuthenticated } = useAuthStore();
  // Lives here (not inside SidebarNav) so TopBar's header hamburger can open
  // the same drawer SidebarNav renders — one shared toggle, one source of truth.
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
    // Not signed in at all (includes having just logged out — LogoutButton's
    // own window.location.href="/" already races to the same place, so
    // matching its target here avoids flashing a stray /login?redirect_to=...
    // on the way out). Only an authenticated-but-wrong-role visitor gets
    // bounced to login.
    router.replace(
      isBasicInfoStep || !isAuthenticated ? "/" : `/login?redirect_to=${encodeURIComponent(pathname)}`
    );
  }, [hydrated, roleAllowed, isBasicInfoStep, isAuthenticated, pathname, router]);

  if (!hydrated || !roleAllowed) return <Spinner />;

  // Onboarding renders with its own clean wizard chrome (no dashboard sidebar).
  if (isOnboarding) return <>{children}</>;

  // Avoid flashing the dashboard before the redirect above kicks in.
  if (!approved) return <Spinner />;

  const sectionTitle =
    Object.entries(SECTION_TITLES).find(([route]) => pathname === route || pathname.startsWith(route + "/"))?.[1];

  return (
    <div className="flex h-screen overflow-hidden bg-gradient-to-br from-brand-cream-100 via-brand-cream-200 to-brand-purple-50/60">
      <SidebarNav mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* No showBack here: every /parlour/* page is a top-level sidebar
            section (peers of Dashboard), not a page drilled into from it —
            a "back to Dashboard" arrow implied a hierarchy that doesn't
            actually exist and just added confusing clutter. */}
        <TopBar
          title={sectionTitle}
          onMenuClick={() => setMobileNavOpen(true)}
        />
        <div className="flex-1 overflow-y-auto">
          <ProfileCompletenessAlert />
          <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
