"use client";
import { Bell, Settings, Search, Menu, ExternalLink, LogOut, UserCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { useLogout } from "@/hooks/useAuth";
import { merchantsApi, adminNotificationsApi } from "@/lib/api-client";
import { timeAgo } from "@/lib/utils";

interface TopBarProps {
  onMenuClick: () => void;
}

/** Closes an open dropdown when the user clicks anywhere outside `ref`. */
function useClickOutside(ref: React.RefObject<HTMLElement | null>, active: boolean, onOutside: () => void) {
  useEffect(() => {
    if (!active) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [active, ref, onOutside]);
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user } = useAuthStore();
  const logout = useLogout();
  const qc = useQueryClient();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  useClickOutside(notifRef, notifOpen, () => setNotifOpen(false));
  const feed = useQuery({
    queryKey: ["admin-notifications-preview"],
    queryFn: () => adminNotificationsApi.getFeed(5).then((r) => r.data),
    // Always on (not gated to notifOpen) — the bell's own unread badge needs
    // a live count before the dropdown is ever opened, not just once it is.
    refetchInterval: 20_000,
  });
  const recent = feed.data?.activities ?? [];
  const unreadCount = feed.data?.unreadPlatformAlerts ?? 0;
  const markAllRead = useMutation({
    mutationFn: () => adminNotificationsApi.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-notifications-preview"] }),
  });

  // Opening the dropdown IS "read" — matches the parlour/client bell, and
  // means there's no separate button to press on the full page either.
  function toggleNotifications() {
    setNotifOpen((o) => !o);
    if (!notifOpen && unreadCount > 0) markAllRead.mutate();
  }

  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  useClickOutside(profileRef, profileOpen, () => setProfileOpen(false));

  async function handleSearch(q: string) {
    setQuery(q);
    if (q.length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await merchantsApi.list({ search: q, limit: 5 });
      setResults(res.data.salons ?? []);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  return (
    <header className="flex h-14 items-center justify-between border-b border-[#F6D6DB]/20 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="-ml-1.5 rounded-lg p-1.5 text-[#2B1E20] hover:bg-[#B8536B]/5 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-base font-bold text-[#2B1E20]">Control Room</h1>
        <span className="hidden sm:block h-4 w-px bg-[#F6D6DB]/40" />
        {/* Global merchant search */}
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search merchant..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="h-8 w-48 xl:w-56 rounded-lg border border-[#F6D6DB]/30 bg-[#FBF4F1] pl-8 pr-3 text-xs placeholder:text-gray-400 focus:border-[#B8536B] focus:outline-none focus:ring-2 focus:ring-[#B8536B]/20"
          />
          {results.length > 0 && (
            <div className="absolute top-full mt-1 w-64 rounded-xl border border-[#F6D6DB]/20 bg-white shadow-lg z-50">
              {results.map((s: any) => (
                <div key={s.id} className="px-3 py-2 text-xs hover:bg-[#B8536B]/5 cursor-pointer">
                  <p className="font-medium text-[#2B1E20]">{s.name}</p>
                  <p className="text-gray-400">{s.area}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative" ref={notifRef}>
          <button
            onClick={toggleNotifications}
            title="Notifications"
            className="relative rounded-lg p-2 text-gray-500 hover:bg-[#B8536B]/5 transition-colors"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#B8536B] px-0.5 text-[9px] font-bold leading-none text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 z-[60] w-72 overflow-hidden rounded-xl border border-[#F6D6DB]/30 bg-white shadow-xl">
              <div className="border-b border-[#F6D6DB]/20 px-4 py-2.5">
                <p className="text-sm font-semibold text-[#2B1E20]">Notifications</p>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {feed.isLoading ? (
                  <p className="px-4 py-6 text-center text-xs text-gray-400">Loading…</p>
                ) : recent.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-gray-400">No notifications yet.</p>
                ) : (
                  recent.map((a: any) => (
                    <div key={a.id} className="border-b border-[#F6D6DB]/10 px-4 py-2.5 last:border-b-0 hover:bg-[#B8536B]/5">
                      <p className="text-sm font-medium text-[#2B1E20]">{a.description}</p>
                      <p className="mt-0.5 text-[11px] text-gray-400">{timeAgo(a.createdAt)}</p>
                    </div>
                  ))
                )}
              </div>
              <Link
                href="/admin/notifications"
                onClick={() => setNotifOpen(false)}
                className="flex items-center justify-center gap-1.5 border-t border-[#F6D6DB]/20 px-4 py-2.5 text-xs font-semibold text-[#B8536B] hover:bg-[#B8536B]/5 transition-colors"
              >
                View All Notifications <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>

        <Link
          href="/admin/settings"
          title="Settings"
          className="rounded-lg p-2 text-gray-500 hover:bg-[#B8536B]/5 transition-colors"
        >
          <Settings className="h-4 w-4" />
        </Link>

        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileOpen((o) => !o)}
            title="My Profile"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-white text-xs font-bold shadow-sm transition-transform hover:scale-105"
          >
            {user?.name?.charAt(0) ?? "A"}
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-11 z-[60] w-52 overflow-hidden rounded-xl border border-[#F6D6DB]/30 bg-white shadow-xl">
              <div className="border-b border-[#F6D6DB]/20 px-4 py-2.5">
                <p className="truncate text-sm font-semibold text-[#2B1E20]">{user?.name ?? "Admin"}</p>
                <p className="truncate text-[11px] text-gray-400">{user?.email}</p>
              </div>
              <Link
                href="/admin/profile"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-4 py-2.5 text-sm text-[#2B1E20] hover:bg-[#B8536B]/5"
              >
                <UserCircle className="h-4 w-4 text-gray-400" /> My Profile
              </Link>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                }}
                className="flex w-full items-center gap-2 border-t border-[#F6D6DB]/10 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
