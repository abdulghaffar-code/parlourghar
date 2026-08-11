"use client";
import { useState } from "react";
import { Building2, CalendarDays, AlertTriangle, Search } from "lucide-react";
import { MerchantTable } from "@/components/admin/parlour-registry/MerchantTable";
import { ParlourDetailDrawer } from "@/components/admin/parlour-registry/ParlourDetailDrawer";
import { StatCard } from "@/components/admin/dashboard/StatCard";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { Input } from "@/components/ui/input";
import { useMerchants } from "@/hooks/useMerchants";

export default function ParlourRegistryPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isLoading } = useMerchants({ search: search || undefined, status: statusFilter || undefined });

  if (isLoading) return <PageSpinner />;

  const salons = data?.salons ?? [];
  const stats = data?.stats ?? {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Parlour Registry</h1>
        <p className="mt-1 text-sm text-gray-500">Merchant Master Registry — Manage all active parlours</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Active Parlours" value={stats.active ?? 0} icon={Building2} iconColor="text-emerald-600" iconBg="bg-emerald-50" />
        <StatCard title="Bookings This Month" value={stats.monthBookings ?? 0} icon={CalendarDays} iconColor="text-brand-purple-600" iconBg="bg-brand-purple-50" />
        <StatCard title="Suspended / Flagged" value={stats.suspendedFlagged ?? 0} icon={AlertTriangle} iconColor="text-red-600" iconBg="bg-red-50" />
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <Input
            placeholder="Search parlour name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl pl-10 shadow-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-gray-200 bg-white px-3.5 text-sm shadow-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
        >
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="FLAGGED">Flagged</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {salons.length === 0
        ? <EmptyState title="No parlours found" description="Adjust your search or filters." />
        : <MerchantTable salons={salons} onView={setSelectedId} />}

      {selectedId && (
        <ParlourDetailDrawer salonId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}
