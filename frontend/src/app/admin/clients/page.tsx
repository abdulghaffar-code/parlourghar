"use client";
import { useState } from "react";
import { Search, Download, Ban, CheckCircle, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatDate } from "@/lib/utils";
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
          <h1 className="text-xl font-bold text-gray-900">Client Directory</h1>
          <p className="text-sm text-gray-500">Customer &amp; Client Account Management</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} className="gap-2">
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <Input placeholder="Search name, email, phone..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <select
          value={standing}
          onChange={(e) => setStanding(e.target.value)}
          className="h-10 rounded-xl border border-input bg-white px-3 text-sm focus:border-brand-purple-400 focus:outline-none"
        >
          <option value="">All Standing</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {clients.length === 0 ? (
        <EmptyState title="No clients found" description="Adjust your search filters." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-xs text-gray-500">
                <th className="py-3 pl-6 pr-3 text-left font-medium">Client</th>
                <th className="py-3 px-3 text-left font-medium">Phone</th>
                <th className="py-3 px-3 text-left font-medium">Region</th>
                <th className="py-3 px-3 text-left font-medium">Bookings</th>
                <th className="py-3 px-3 text-left font-medium">Joined</th>
                <th className="py-3 px-3 text-left font-medium">Standing</th>
                <th className="py-3 pl-3 pr-6 text-left font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {clients.map((c: any) => (
                <tr
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className="hover:bg-gray-50/50 cursor-pointer transition-colors"
                >
                  <td className="py-3 pl-6 pr-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-purple-100 text-brand-purple-700 text-xs font-bold">
                        {c.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{c.name}</p>
                        <p className="text-xs text-gray-400">{c.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-gray-600 text-xs">{c.phone ?? "—"}</td>
                  <td className="py-3 px-3 text-gray-600">{c.area ?? "—"}</td>
                  <td className="py-3 px-3 font-semibold text-gray-800">{c.bookingCount ?? 0}</td>
                  <td className="py-3 px-3 text-xs text-gray-400">{formatDate(c.createdAt)}</td>
                  <td className="py-3 px-3">
                    <StatusBadge status={c.isSuspended ? "SUSPENDED" : "ACTIVE"} />
                  </td>
                  <td className="py-3 pl-3 pr-6" onClick={(e) => e.stopPropagation()}>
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
                          className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                        >
                          <CheckCircle className="h-3 w-3" /> Reactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => suspend.mutate(c.id)}
                          disabled={suspend.isPending}
                          className="flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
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
      )}

      {selectedId && (
        <ClientDetailDrawer clientId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}
