"use client";
import { Bell, Settings, Search, Menu } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { merchantsApi } from "@/lib/api-client";

interface TopBarProps {
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user } = useAuthStore();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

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
    <header className="flex h-14 items-center justify-between border-b border-[#F4E1D2]/20 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="-ml-1.5 rounded-lg p-1.5 text-[#2C2C2C] hover:bg-[#B76E79]/5 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-base font-bold text-[#2C2C2C]">Control Room</h1>
        <span className="hidden sm:block h-4 w-px bg-[#F4E1D2]/40" />
        {/* Global merchant search */}
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search merchant..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="h-8 w-48 xl:w-56 rounded-lg border border-[#F4E1D2]/30 bg-[#FAF7F2] pl-8 pr-3 text-xs placeholder:text-gray-400 focus:border-[#B76E79] focus:outline-none focus:ring-2 focus:ring-[#B76E79]/20"
          />
          {results.length > 0 && (
            <div className="absolute top-full mt-1 w-64 rounded-xl border border-[#F4E1D2]/20 bg-white shadow-lg z-50">
              {results.map((s: any) => (
                <div key={s.id} className="px-3 py-2 text-xs hover:bg-[#B76E79]/5 cursor-pointer">
                  <p className="font-medium text-[#2C2C2C]">{s.name}</p>
                  <p className="text-gray-400">{s.area}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          href="/admin/notifications"
          title="Notifications"
          className="relative rounded-lg p-2 text-gray-500 hover:bg-[#B76E79]/5 transition-colors"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#B76E79]" />
        </Link>
        <Link
          href="/admin/settings"
          title="Settings"
          className="rounded-lg p-2 text-gray-500 hover:bg-[#B76E79]/5 transition-colors"
        >
          <Settings className="h-4 w-4" />
        </Link>
        <Link
          href="/admin/profile"
          title="My Profile"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#B76E79] to-[#E88292] text-white text-xs font-bold shadow-sm transition-transform hover:scale-105"
        >
          {user?.name?.charAt(0) ?? "A"}
        </Link>
      </div>
    </header>
  );
}
