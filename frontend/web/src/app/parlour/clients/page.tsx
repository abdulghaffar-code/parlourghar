"use client";
import { useState } from "react";
import { Search, Download, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api-client";
import { getInitials, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ClientRecord } from "@/types/parlour";

const MOCK_CLIENTS: ClientRecord[] = [
  { id: "1", name: "Ahmed Ali",   email: "ahmed.ali@example.pk", phone: "+92 300 1234567", area: "Clifton, Karachi",         bookingCount: 24, standing: "ACTIVE" },
  { id: "2", name: "Sara Khan",   email: "skhan.88@gmail.com",   phone: "+92 321 9876543", area: "DHA Phase 6, Karachi",     bookingCount: 12, standing: "ACTIVE" },
  { id: "3", name: "Raza Malik",  email: "raza.malik@outlook.com",phone: "+92 333 4455667",area: "Gulshan-e-Iqbal, Karachi", bookingCount: 2,  standing: "SUSPENDED" },
  { id: "4", name: "Zainab Zehra",email: "z.zehra@university.edu.pk",phone: "+92 312 3334445",area: "Nazimabad No. 4",      bookingCount: 8,  standing: "ACTIVE" },
  { id: "5", name: "Fahad Jameel",email: "fahad.j@logistics.com", phone: "+92 345 5566778", area: "DHA City, Karachi",      bookingCount: 41, standing: "ACTIVE" },
];

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "SUSPENDED">("ALL");
  const [quickPriceOpen, setQuickPriceOpen] = useState(false);

  const { data: clients } = useQuery<ClientRecord[]>({
    queryKey: ["clients"],
    queryFn: () => dashboardApi.getClients().then((r) => r.data),
    placeholderData: MOCK_CLIENTS,
  });

  const list = (clients ?? MOCK_CLIENTS)
    .filter((c) => statusFilter === "ALL" || c.standing === statusFilter)
    .filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.email.includes(search));

  return (
    <div className="relative">
      {/* Header */}
      <div className="mb-5 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customer Directory</h1>
          <p className="text-sm text-gray-500">Manage and audit centralized client records and financial standing.</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" /> Export Client CSV Log
        </Button>
      </div>

      {/* Filters */}
      <div className="mb-4 flex items-center gap-3">
        <div className="flex flex-1 items-center gap-2 rounded-xl border bg-white px-4 py-2.5 max-w-sm">
          <Search className="h-4 w-4 text-gray-400" />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients by phone, email, name..." className="flex-1 text-sm focus:outline-none"
          />
        </div>
        <div className="flex gap-1.5">
          {(["ALL", "ACTIVE", "SUSPENDED"] as const).map((f) => (
            <button key={f} onClick={() => setStatusFilter(f)}
              className={cn("rounded-xl px-4 py-2 text-sm font-medium transition-colors", statusFilter === f ? "bg-brand-purple-600 text-white" : "bg-white border text-gray-600 hover:bg-gray-50")}>
              {f === "ALL" ? "All Clients" : f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border bg-white overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-gray-50">
              {["CLIENT DETAILS", "MOBILE NUMBER", "LOCATION REGION", "BOOKINGS", "STANDING", "ACTIONS"].map((h) => (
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
                <td className="px-5 py-4">
                  <div className="flex gap-2">
                    <button className="text-sm font-medium text-brand-purple-600 hover:underline">Ledger</button>
                    {c.standing === "SUSPENDED" && (
                      <button className="text-sm font-medium text-green-600 hover:underline">Reactivate</button>
                    )}
                  </div>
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
      <div className="mt-5 grid grid-cols-3 gap-4">
        {[
          { label: "TOTAL MANAGED", value: "1,240", sub: "+12%", color: "text-green-600" },
          { label: "ACTIVE ENTRIES", value: "1,102", sub: "", color: "" },
          { label: "FLAGGED / SUSPENDED", value: "138", sub: "", color: "text-red-500" },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="rounded-2xl border bg-white p-5">
            <p className="text-[10px] uppercase font-semibold tracking-wider text-gray-400">{label}</p>
            <p className={cn("mt-1 text-2xl font-bold", color || "text-gray-900")}>{value}</p>
            {sub && <p className="text-xs text-green-600">{sub}</p>}
          </div>
        ))}
      </div>

      {/* Quick Price Update widget */}
      {quickPriceOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-80 rounded-2xl bg-brand-purple-700 p-5 text-white shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span>⚡</span>
              <span className="font-bold">Quick Price Update</span>
            </div>
            <button onClick={() => setQuickPriceOpen(false)}><X className="h-4 w-4" /></button>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-white/70 mb-1">Selected Service</p>
              <select className="w-full rounded-xl border-0 bg-white/20 px-3 py-2 text-sm text-white">
                <option>Rajasthani Bridal Mehendi</option>
              </select>
            </div>
            <div>
              <p className="text-xs text-white/70 mb-1">New Pricing Value in PKR</p>
              <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                <span className="text-sm font-medium text-gray-500">PKR</span>
                <input type="number" defaultValue={0} className="flex-1 text-sm text-gray-900 focus:outline-none" />
              </div>
            </div>
            <button className="w-full rounded-xl bg-white py-2.5 text-sm font-bold text-brand-purple-700">Apply Changes</button>
          </div>
        </div>
      )}

      <button
        onClick={() => setQuickPriceOpen(!quickPriceOpen)}
        className="fixed bottom-6 left-[230px] z-40 rounded-full bg-brand-magenta-500 px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-brand-magenta-600"
      >
        + Add New Service
      </button>
    </div>
  );
}
