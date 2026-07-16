"use client";
import { useRequireRole } from "@/hooks/useRequireRole";
import { SidebarNav } from "@/components/parlour/layout/SidebarNav";
import { TopBar } from "@/components/parlour/layout/TopBar";

export default function ParlourDashboardLayout({ children }: { children: React.ReactNode }) {
  const { hydrated, allowed } = useRequireRole(["SALON_OWNER"]);

  if (!hydrated || !allowed) {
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
