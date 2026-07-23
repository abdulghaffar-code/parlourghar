"use client";
import { useState } from "react";
import { Bell, Settings, Search } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { getInitials } from "@/lib/utils";
import { useNotificationStore } from "@/store/notificationStore";

interface TopBarProps {
  searchPlaceholder?: string;
}

export function TopBar({ searchPlaceholder = "Search bookings or staff..." }: TopBarProps) {
  const hydrated = useHydration();
  const { user } = useAuthStore();
  const { items, unread, markAllRead } = useNotificationStore();
  const [open, setOpen] = useState(false);

  function toggleNotifications() {
    setOpen((o) => !o);
    if (!open) markAllRead();
  }

  return (
    <header className="flex h-14 items-center justify-between border-b bg-white px-6">
      <div className="flex flex-1 items-center gap-3 max-w-sm">
        <Search className="h-4 w-4 text-gray-400 shrink-0" />
        <input
          type="text"
          placeholder={searchPlaceholder}
          className="w-full bg-transparent text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            onClick={toggleNotifications}
            className="relative rounded-full p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {hydrated && unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-magenta-500 px-1 text-[10px] font-bold text-white">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 top-11 z-50 w-72 overflow-hidden rounded-xl border bg-white shadow-xl">
              <div className="border-b px-4 py-2.5">
                <p className="text-sm font-semibold text-gray-900">Notifications</p>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {items.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-gray-400">No notifications yet.</p>
                ) : (
                  items.map((n) => (
                    <div key={n.id} className="border-b px-4 py-2.5 last:border-b-0 hover:bg-gray-50">
                      <p className="text-sm font-medium text-gray-800">{n.title}</p>
                      {n.description && <p className="text-xs text-gray-500">{n.description}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        <button className="rounded-full p-2 text-gray-500 hover:bg-gray-100">
          <Settings className="h-5 w-5" />
        </button>
        {hydrated && user ? (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-brand-purple-100 flex items-center justify-center text-xs font-bold text-brand-purple-700">
              {getInitials(user.name)}
            </div>
          </div>
        ) : (
          <div className="h-8 w-8 rounded-full bg-gray-200" />
        )}
      </div>
    </header>
  );
}
