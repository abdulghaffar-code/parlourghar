"use client";
import Link from "next/link";
import NextImage from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Calendar, Users, Scissors, UserCheck, Star, Settings, LogOut,
  X, Image, Bell, UserCog,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { useLogout } from "@/hooks/useAuth";
import { useMerchantBookings } from "@/hooks/useMerchantBookings";
import type { Booking } from "@/types";

const NAV = [
  { href: "/parlour/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/parlour/bookings",   label: "Bookings",   icon: Calendar },
  { href: "/parlour/clients",    label: "Clients",    icon: Users },
  { href: "/parlour/services",   label: "Services",   icon: Scissors },
  { href: "/parlour/staff",      label: "Staff",      icon: UserCheck },
  { href: "/parlour/reviews",    label: "Reviews",    icon: Star },
  { href: "/parlour/media",      label: "Media",      icon: Image },
  { href: "/parlour/notifications", label: "Notifications", icon: Bell },
  { href: "/parlour/profile",    label: "Profile",    icon: UserCog },
  { href: "/parlour/settings",   label: "Settings",   icon: Settings },
];

interface SidebarNavProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

// Mobile toggling is driven by TopBar's hamburger button (state lives in
// ParlourShell) — previously this had its own bottom-left floating toggle,
// but that sat in the exact corner Next.js's dev-tools indicator renders in,
// so it was invisible/unclickable in dev and was an easy-to-miss floating
// button in prod. A header hamburger is the standard, discoverable pattern.
export function SidebarNav({ mobileOpen, onMobileClose }: SidebarNavProps) {
  const pathname = usePathname();
  const hydrated = useHydration();
  const { user } = useAuthStore();
  const handleLogout = useLogout();

  // Bookings still needing this parlour's action (accept/reject) — badges
  // the "Bookings" link the same way a new registration badges "Parlour
  // Approval" on the admin side. Shares its query/cache with the bookings
  // page itself (same hook, no args), so this costs nothing extra there and
  // just keeps polling quietly on every other page.
  const { data: allBookings } = useMerchantBookings();
  const pendingBookingsCount = ((allBookings ?? []) as Booking[]).filter(
    (b) => b.status === "PENDING" || b.status === "AWAITING_SLOT"
  ).length;

  const sidebarContent = (
    <>
      {/* Brand header */}
      <div className="flex items-center gap-3 border-b border-brand-magenta-300/20 px-5 py-5">
        <NextImage src="/logo/icon.png" alt="Findparlour" width={36} height={36} className="h-9 w-9 shrink-0 object-contain" />
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold text-brand-dark-800 leading-tight">Findparlour</p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-purple-500">
            Partner Dashboard
          </p>
        </div>
      </div>


      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
          Main Menu
        </p>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          const badge = href === "/parlour/bookings" ? pendingBookingsCount : 0;
          return (
            <Link
              key={href}
              href={href}
              onClick={onMobileClose}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-gradient-to-r from-brand-purple-500 to-brand-purple-400 text-white shadow-md shadow-brand-purple-500/20"
                  : "text-brand-dark-800/60 hover:bg-brand-purple-500/5 hover:text-brand-dark-800"
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-white/80" />
              )}
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-brand-dark-800/40 group-hover:text-brand-purple-500")} />
              <span className="flex-1">{label}</span>
              {badge > 0 && (
                <span
                  className={cn(
                    "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none",
                    active ? "bg-white text-brand-purple-600" : "bg-brand-magenta-500 text-white"
                  )}
                >
                  {badge > 9 ? "9+" : badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom: user profile */}
      <div className="border-t border-brand-magenta-300/20 p-3">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
          <Link
            href="/parlour/profile"
            onClick={onMobileClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-purple-500/10 text-xs font-bold text-brand-purple-600 hover:ring-2 hover:ring-brand-purple-300 transition-all"
          >
            {hydrated && user?.name ? getInitials(user.name) : "?"}
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-brand-dark-800">
              {hydrated && user?.name ? user.name : "Merchant"}
            </p>
            <p className="text-[10px] text-gray-400">Salon Owner</p>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); handleLogout(); }}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
            aria-label="Logout"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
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
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-brand-magenta-300/20 bg-white">
        {sidebarContent}
      </aside>
    </>
  );
}
