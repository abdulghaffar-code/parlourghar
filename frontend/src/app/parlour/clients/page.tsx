"use client";
import { useState } from "react";
import { Search, Download } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api-client";
import { getInitials, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ClientRecord } from "@/types/parlour";

function exportClientsCsv(clients: ClientRecord[]) {
  const header = ["Name", "Email", "Phone", "Area", "Bookings", "Standing", "Last Booking"];
  const rows = clients.map((c) => [
    c.name,
    c.email,
    c.phone ?? "",
    c.area ?? "",
    String(c.bookingCount),
    c.standing,
    c.lastBookingAt ? new Date(c.lastBookingAt).toLocaleDateString() : "",
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `parlourghar-clients-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "SUSPENDED">("ALL");

  const { data: clients } = useQuery<ClientRecord[]>({
    queryKey: ["clients"],
    queryFn: () => dashboardApi.getClients().then((r) => r.data),
  });

  const list = (clients ?? [])
    .filter((c) => statusFilter === "ALL" || c.standing === statusFilter)
    .filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.email.includes(search));

  const totalManaged = (clients ?? []).length;
  const activeEntries = (clients ?? []).filter(c => c.standing === "ACTIVE").length;
  const flaggedSuspended = (clients ?? []).filter(c => c.standing !== "ACTIVE").length;

  return (
    <div className="relative">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Customer Directory</h1>
          <p className="text-sm text-gray-500">Manage and audit centralized client records and financial standing.</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2 self-start" onClick={() => exportClientsCsv(list)}>
          <Download className="h-4 w-4" /> Export Client CSV Log
        </Button>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex w-full items-center gap-2 rounded-xl border border-brand-magenta-100 bg-white shadow-soft px-4 py-2.5 sm:max-w-sm">
          <Search className="h-4 w-4 shrink-0 text-gray-400" />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients by phone, email, name..." className="w-full min-w-0 flex-1 text-sm focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "ACTIVE", "SUSPENDED"] as const).map((f) => (
            <button key={f} onClick={() => setStatusFilter(f)}
              className={cn("rounded-xl px-4 py-2 text-sm font-medium transition-colors", statusFilter === f ? "bg-brand-purple-600 text-white" : "bg-white border text-gray-600 hover:bg-gray-50")}>
              {f === "ALL" ? "All Clients" : f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Table — horizontal scroll on narrow screens instead of squeezing/cutting off columns */}
      <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b bg-gray-50">
              {["CLIENT DETAILS", "MOBILE NUMBER", "LOCATION REGION", "BOOKINGS", "STANDING"].map((h) => (
                <th key={h} className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-purple-100 text-xs font-bold text-brand-purple-700">
                      {getInitials(c.name)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{c.name}</p>
                      <p className="text-xs text-gray-400">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 text-sm text-gray-700">{c.phone}</td>
                <td className="px-5 py-4 text-sm text-gray-700">{c.area}</td>
                <td className="px-5 py-4">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-700">
                    {c.bookingCount}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <Badge variant={c.standing === "ACTIVE" ? "active" : "suspended"}>
                    {c.standing === "ACTIVE" ? "● Active" : "⊘ Suspended"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t px-5 py-3 text-sm text-gray-500">
          Showing 1–{list.length} of {list.length} clients
        </div>
      </div>

      {/* Stat cards */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "TOTAL MANAGED", value: totalManaged.toString(), sub: "", color: "text-green-600" },
          { label: "ACTIVE ENTRIES", value: activeEntries.toString(), sub: "", color: "" },
          { label: "FLAGGED / SUSPENDED", value: flaggedSuspended.toString(), sub: "", color: "text-red-500" },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
            <p className="text-[10px] uppercase font-semibold tracking-wider text-gray-400">{label}</p>
            <p className={cn("mt-1 text-2xl font-bold", color || "text-gray-900")}>{value}</p>
            {sub && <p className="text-xs text-green-600">{sub}</p>}
          </div>
        ))}
      </div>

    </div>
  );
}
