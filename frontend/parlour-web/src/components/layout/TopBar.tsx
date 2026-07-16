"use client";
import { Bell, Settings, Search } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { getInitials } from "@/lib/utils";

interface TopBarProps {
  searchPlaceholder?: string;
}

export function TopBar({ searchPlaceholder = "Search bookings or staff..." }: TopBarProps) {
  const hydrated = useHydration();
  const { user } = useAuthStore();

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
        <button className="relative rounded-full p-2 text-gray-500 hover:bg-gray-100">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-magenta-500" />
        </button>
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
