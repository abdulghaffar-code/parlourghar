"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ExternalLink, Menu, ArrowLeft } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { getInitials } from "@/lib/utils";
import { useNotificationStore } from "@/store/notificationStore";

interface TopBarProps {
  title?: string;
  onMenuClick: () => void;
  /** Shown on every dashboard page except the Dashboard itself. */
  showBack?: boolean;
}

export function TopBar({ title, onMenuClick, showBack }: TopBarProps) {
  const hydrated = useHydration();
  const router = useRouter();
  const { user } = useAuthStore();
  const { items, unread, markAllRead } = useNotificationStore();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  function toggleNotifications() {
    setOpen((o) => !o);
    if (!open) markAllRead();
  }

  // Close the dropdown when clicking anywhere outside it.
  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    // relative z-50: the notification dropdown below overflows past this
    // header's own height into the main content area underneath — without
    // an explicit raised position here, that overflow painted BEHIND the
    // scrollable content div (its later DOM sibling), not above it, no
    // matter how high the dropdown's own z-index was set.
    <header className="relative z-50 flex h-16 items-center justify-between border-b border-brand-magenta-300/20 bg-white/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-2">
        <button
          onClick={onMenuClick}
          className="-ml-1.5 mr-1 rounded-lg p-1.5 text-brand-dark-800 hover:bg-brand-purple-500/5 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        {showBack && (
          <button
            onClick={() => router.push("/parlour/dashboard")}
            className="mr-1 rounded-lg p-1.5 text-brand-dark-800 hover:bg-brand-purple-500/5"
            aria-label="Back to Dashboard"
            title="Back to Dashboard"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        {title && (
          <>
            <h1 className="text-lg font-semibold text-brand-dark-800">{title}</h1>
            <span className="ml-1 hidden h-4 w-px bg-brand-magenta-300/40 sm:block" />
            <span className="hidden text-xs font-medium text-gray-400 sm:block">
              Findparlour Partner Dashboard
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative" ref={panelRef}>
          <button
            onClick={toggleNotifications}
            className="relative rounded-full p-2 text-gray-500 hover:bg-brand-purple-500/5 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {hydrated && unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-purple-500 px-1 text-[10px] font-bold text-white shadow-sm">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>

          {open && (
            // Mobile: `fixed` + centered horizontally on the viewport — it
            // used to stay `absolute right-0` under the bell no matter the
            // screen size, which on a phone reads as pinned to the right
            // edge instead of a centered panel. From `sm` up (room for it to
            // sit anchored under the icon without crowding anything) it goes
            // back to the original right-anchored dropdown.
            <div className="fixed left-1/2 top-16 z-[60] w-[min(20rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-xl border border-brand-magenta-300/20 bg-white shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:w-[min(18rem,calc(100vw-2rem))] sm:translate-x-0">
              <div className="border-b border-brand-magenta-300/20 px-4 py-2.5">
                <p className="text-sm font-semibold text-brand-dark-800">Notifications</p>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {items.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-gray-400">No notifications yet.</p>
                ) : (
                  items.map((n) => (
                    <div key={n.id} className="border-b border-brand-magenta-300/10 px-4 py-2.5 last:border-b-0 hover:bg-brand-purple-500/5">
                      <p className="text-sm font-medium text-brand-dark-800">{n.title}</p>
                      {n.description && <p className="text-xs text-gray-500">{n.description}</p>}
                    </div>
                  ))
                )}
              </div>
              <Link
                href="/parlour/notifications"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-1.5 border-t border-brand-magenta-300/20 px-4 py-2.5 text-xs font-semibold text-brand-purple-600 hover:bg-brand-purple-50 transition-colors"
              >
                View All Notifications <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>
        {/* Personal account (name/phone/password) — the salon's own business
            settings live separately at /parlour/settings, reachable from the
            sidebar. */}
        {hydrated && user ? (
          <Link
            href="/parlour/profile"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-purple-500/10 to-brand-purple-400/10 text-xs font-bold text-brand-purple-500 shadow-sm hover:ring-2 hover:ring-brand-purple-300 transition-all"
            aria-label="Profile"
          >
            {getInitials(user.name)}
          </Link>
        ) : (
          <div className="h-8 w-8 rounded-full bg-brand-magenta-300/40" />
        )}
      </div>
    </header>
  );
}
