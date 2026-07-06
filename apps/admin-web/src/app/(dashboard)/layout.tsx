"use client";
import { useEffect } from "react";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { TopBar } from "@/components/layout/TopBar";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { useHydration } from "@/hooks/useHydration";
import { Providers } from "@/app/providers";
import { authWebUrl } from "@/lib/auth-redirect";

function DashboardShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAdminAuthStore();
  const hydrated = useHydration();

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated || (user?.role !== "ADMIN" && user?.role !== "SUPER_ADMIN")) {
      window.location.href = authWebUrl(window.location.pathname);
    }
  }, [hydrated, isAuthenticated, user]);

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-600 border-t-transparent" />
      </div>
    );
  }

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

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <Providers><DashboardShell>{children}</DashboardShell></Providers>;
}
