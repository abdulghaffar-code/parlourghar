"use client";

import { useState } from "react";
import { useRequireRole } from "@/hooks/useRequireRole";
import { SidebarNav } from "@/components/admin/layout/SidebarNav";
import { TopBar } from "@/components/admin/layout/TopBar";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { hydrated, allowed } = useRequireRole(["ADMIN", "SUPER_ADMIN"]);
  // Lives here (not inside SidebarNav) so TopBar's header hamburger can open
  // the same drawer SidebarNav renders — one shared toggle, one source of truth.
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (!hydrated || !allowed) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FAF7F2]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#B76E79] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#FAF7F2]">
      <SidebarNav mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar onMenuClick={() => setMobileNavOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
