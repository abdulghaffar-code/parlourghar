"use client";
import { Bell, Settings, Search } from "lucide-react";
import { useState } from "react";
import { useAdminAuthStore } from "@/store/adminAuthStore";
import { merchantsApi } from "@/lib/api-client";

export function TopBar() {
  const { user } = useAdminAuthStore();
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
    <header className="flex h-14 items-center justify-between border-b bg-white px-6">
      <div className="flex items-center gap-3">
        <h1 className="text-base font-bold text-gray-900">Control Room</h1>
        <span className="hidden sm:block h-4 w-px bg-gray-200" />
        {/* Global merchant search */}
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search merchant..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="h-8 w-56 rounded-lg border bg-gray-50 pl-8 pr-3 text-xs focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
          />
          {results.length > 0 && (
            <div className="absolute top-full mt-1 w-64 rounded-xl border bg-white shadow-lg z-50">
              {results.map((s: any) => (
                <div key={s.id} className="px-3 py-2 text-xs hover:bg-gray-50 cursor-pointer">
                  <p className="font-medium text-gray-800">{s.name}</p>
                  <p className="text-gray-400">{s.area}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100">
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand-magenta-500" />
        </button>
        <button className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
          <Settings className="h-4 w-4" />
        </button>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-magenta-500 text-white text-xs font-bold">
          {user?.name?.charAt(0) ?? "A"}
        </div>
      </div>
    </header>
  );
}
