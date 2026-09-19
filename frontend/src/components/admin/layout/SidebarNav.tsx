"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Building2, Users, Star,
  CheckSquare, LogOut, X, BellRing, UserCog, Settings, BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useLogout } from "@/hooks/useAuth";
import { useApprovalQueue } from "@/hooks/useApprovalQueue";

const NAV = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Parlour Registry", href: "/admin/parlour-registry", icon: Building2 },
  { label: "Clients", href: "/admin/clients", icon: Users },
  { label: "Reviews", href: "/admin/reviews", icon: Star },
  { label: "Blog", href: "/admin/blog", icon: BookOpen },
  { label: "Parlour Approval", href: "/admin/parlour-approval", icon: CheckSquare },
  { label: "Notifications", href: "/admin/notifications", icon: BellRing },
  { label: "Profile", href: "/admin/profile", icon: UserCog },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

interface SidebarNavProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

// Mobile toggling is driven by TopBar's hamburger button (state lives in
// AdminShell) — previously this had its own bottom-left floating toggle,
// but that sat in the exact corner Next.js's dev-tools indicator renders in,
// so it was invisible/unclickable in dev and was an easy-to-miss floating
// button in prod. A header hamburger is the standard, discoverable pattern.
export function SidebarNav({ mobileOpen, onMobileClose }: SidebarNavProps) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const handleLogout = useLogout();
  // Pending parlour-registration requests — badges the "Parlour Approval"
  // link the same way a new booking badges "Bookings" on the parlour side.
  const { data: pendingApprovals } = useApprovalQueue();
  const pendingCount = pendingApprovals?.length ?? 0;

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="flex items-center gap-2.5 border-b border-[#F6D6DB]/20 px-6 py-5">
        <Image src="/logo/icon.png" alt="Findparlour" width={32} height={32} className="h-8 w-8 object-contain" />
        <div>
          <p className="font-display text-sm font-extrabold text-[#2B1E20] leading-tight">Findparlour</p>
          <p className="text-[10px] font-medium text-[#B8536B]/60 uppercase tracking-wider">Control Room</p>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          const badge = href === "/admin/parlour-approval" ? pendingCount : 0;
          return (
            <Link
              key={href}
              href={href}
              onClick={onMobileClose}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-[#B8536B] text-white shadow-sm shadow-[#B8536B]/20"
                  : "text-[#2B1E20]/60 hover:bg-[#B8536B]/5 hover:text-[#2B1E20]"
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-white" : "text-[#2B1E20]/40")} />
              <span className="flex-1">{label}</span>
              {badge > 0 && (
                <span
                  className={cn(
                    "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none",
                    active ? "bg-white text-[#B8536B]" : "bg-[#B8536B] text-white"
                  )}
                >
                  {badge > 9 ? "9+" : badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-[#F6D6DB]/20 px-4 py-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-white text-xs font-bold">
            {user?.name?.charAt(0) ?? "A"}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#2B1E20]">{user?.name ?? "Admin"}</p>
            <p className="truncate text-xs text-[#2B1E20]/50">{user?.role ?? "ADMIN"}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile overlay sidebar — opened via TopBar's hamburger */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onMobileClose}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl animate-in slide-in-from-left">
            <button
              onClick={onMobileClose}
              className="absolute right-3 top-4 rounded-full p-1 text-gray-400 hover:bg-gray-100"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop + tablet sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 border-r border-[#F6D6DB]/20 bg-white">
        {sidebarContent}
      </aside>
    </>
  );
}
