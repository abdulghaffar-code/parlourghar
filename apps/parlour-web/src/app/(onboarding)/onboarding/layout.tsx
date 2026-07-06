"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { Stepper } from "@/components/layout/Stepper";
import { authWebUrl } from "@/lib/auth-redirect";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const { currentStep } = useOnboardingStore();
  const { isAuthenticated, user } = useAuthStore();
  const hydrated = useHydration();

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated || user?.role !== "SALON_OWNER") {
      window.location.href = authWebUrl("/register", window.location.pathname);
    }
  }, [hydrated, isAuthenticated, user]);

  // Show spinner until hydrated
  if (!hydrated || !isAuthenticated || user?.role !== "SALON_OWNER") {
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
