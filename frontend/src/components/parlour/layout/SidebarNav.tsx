"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Calendar, Users, Scissors, UserCheck, Star, Settings, LogOut, Plus, BadgePercent,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { useLogout } from "@/hooks/useAuth";

const NAV = [
  { href: "/parlour/dashboard",  label: "Dashboard",  icon: LayoutDashboard },
  { href: "/parlour/bookings",   label: "Bookings",   icon: Calendar },
  { href: "/parlour/clients",    label: "Clients",    icon: Users },
  { href: "/parlour/services",   label: "Services",   icon: Scissors },
  { href: "/parlour/offers",     label: "Offers",     icon: BadgePercent },
  { href: "/parlour/staff",      label: "Staff",      icon: UserCheck },
  { href: "/parlour/reviews",    label: "Reviews",    icon: Star },
  { href: "/parlour/settings",   label: "Setting",    icon: Settings },
];

export function SidebarNav() {
  const pathname = usePathname();
  const hydrated = useHydration();
  const { user } = useAuthStore();
  const handleLogout = useLogout();

  return (
    <aside className="flex h-screen w-[210px] shrink-0 flex-col border-r bg-white">
      {/* Salon identity */}
      <div className="flex flex-col items-center gap-1 border-b px-4 py-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-purple-100">
          <Scissors className="h-6 w-6 text-brand-purple-600" />
        </div>
        <p className="mt-1 text-center text-sm font-bold text-brand-purple-700 leading-tight">
          {hydrated && user?.name ? user.name : "My Salon"}
        </p>
        <span className="text-[10px] font-semibold uppercase tracking-widest text-brand-magenta-500">
          Elite Merchant
        </span>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-purple-600 text-white"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="border-t p-3 space-y-0.5">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>

      {/* FAB */}
      <div className="p-3">
        <Link
          href="/parlour/bookings?new=1"
          className="flex items-center justify-center gap-2 w-full rounded-xl bg-brand-magenta-500 py-3 text-sm font-bold text-white hover:bg-brand-magenta-600 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Appointment
        </Link>
      </div>
    </aside>
  );
}
