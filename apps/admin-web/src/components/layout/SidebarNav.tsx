"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Building2, Users, DollarSign,
  FileText, CheckSquare, LogOut, Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { useRouter } from "next/navigation";

const NAV = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Parlour Registry", href: "/parlour-registry", icon: Building2 },
  { label: "Clients", href: "/clients", icon: Users },
  { label: "Financials", href: "/financials", icon: DollarSign },
  { label: "Audit Logs", href: "/audit-logs", icon: FileText },
  { label: "Parlour Approval", href: "/parlour-approval", icon: CheckSquare },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { clearAuth, user } = useAdminAuthStore();
  const router = useRouter();

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  return (
    <aside className="flex h-screen w-60 flex-col border-r bg-white">
      {/* Logo */}
      <div className="flex items-center gap-2.5 border-b px-6 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-purple-600">
          <Shield className="h-4 w-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-extrabold text-gray-900 leading-tight">ParlourGhar</p>
          <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider">Control Room</p>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-purple-50 text-brand-purple-700"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-brand-purple-600" : "text-gray-400")} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t px-4 py-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-magenta-500 text-white text-xs font-bold">
            {user?.name?.charAt(0) ?? "A"}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-800">{user?.name ?? "Admin"}</p>
            <p className="truncate text-xs text-gray-400">{user?.role ?? "ADMIN"}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </aside>
  );
}
