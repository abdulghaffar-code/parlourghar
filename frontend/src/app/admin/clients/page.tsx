"use client";
import { useState } from "react";
import { Search, Download, Ban, CheckCircle, Eye, Phone, MapPin, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatDate, getInitials, cn } from "@/lib/utils";
import { useAdminClients, useSuspendClient, useReactivateClient } from "@/hooks/useClients";
import { adminClientsApi } from "@/lib/api-client";
import { ClientDetailDrawer } from "@/components/admin/clients/ClientDetailDrawer";

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const [standing, setStanding] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isLoading } = useAdminClients({ search: search || undefined, standing: standing || undefined });
  const suspend = useSuspendClient();
  const reactivate = useReactivateClient();

  const clients = data?.clients ?? [];

  async function handleExport() {
    const res = await adminClientsApi.exportCsv();
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clients.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) return <PageSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Client Directory</h1>
          <p className="mt-1 text-sm text-gray-500">Customer &amp; Client Account Management</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} className="gap-2">
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <Input placeholder="Search name, email, phone..." value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-xl pl-10 shadow-sm" />
        </div>
        <select
          value={standing}
          onChange={(e) => setStanding(e.target.value)}
          className="h-10 rounded-xl border border-gray-200 bg-white px-3.5 text-sm shadow-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
        >
          <option value="">All Standing</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {clients.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-white">
          <EmptyState title="No clients found" description="Adjust your search filters." />
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/60 text-xs text-gray-400">
                  <th className="py-3.5 pl-6 pr-3 text-left font-semibold">Client</th>
                  <th className="py-3.5 px-3 text-left font-semibold">Phone</th>
                  <th className="py-3.5 px-3 text-left font-semibold">Region</th>
                  <th className="py-3.5 px-3 text-left font-semibold">Bookings</th>
                  <th className="py-3.5 px-3 text-left font-semibold">Joined</th>
                  <th className="py-3.5 px-3 text-left font-semibold">Standing</th>
                  <th className="py-3.5 pl-3 pr-6 text-left font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {clients.map((c: any) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className="group cursor-pointer transition-colors hover:bg-brand-purple-50/40"
                  >
                    <td className="py-3.5 pl-6 pr-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple-600 to-brand-magenta-500 text-xs font-extrabold text-white shadow-sm">
                          {getInitials(c.name ?? "?")}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900 transition-colors group-hover:text-brand-purple-700">{c.name}</p>
                          <p className="truncate text-xs text-gray-400">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-gray-300" /> {c.phone ?? "—"}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-gray-300" /> {c.area ?? "—"}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="inline-flex items-center rounded-full bg-brand-purple-50 px-2 py-0.5 text-xs font-bold text-brand-purple-700">
                        {c.bookingCount ?? 0}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3 w-3 text-gray-300" /> {formatDate(c.createdAt)}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge status={c.isSuspended ? "SUSPENDED" : "ACTIVE"} />
                    </td>
                    <td className="py-3.5 pl-3 pr-6" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedId(c.id)}
                          className="gap-1.5"
                        >
                          <Eye className="h-3 w-3" /> View
                        </Button>
                        {c.isSuspended ? (
                          <button
                            onClick={() => reactivate.mutate(c.id)}
                            disabled={reactivate.isPending}
                            className={cn(
                              "flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100 transition-colors hover:bg-emerald-100",
                              reactivate.isPending && "opacity-60"
                            )}
                          >
                            <CheckCircle className="h-3 w-3" /> Reactivate
                          </button>
                        ) : (
                          <button
                            onClick={() => suspend.mutate(c.id)}
                            disabled={suspend.isPending}
                            className={cn(
                              "flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 ring-1 ring-inset ring-red-100 transition-colors hover:bg-red-100",
                              suspend.isPending && "opacity-60"
                            )}
                          >
                            <Ban className="h-3 w-3" /> Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedId && (
        <ClientDetailDrawer clientId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}
