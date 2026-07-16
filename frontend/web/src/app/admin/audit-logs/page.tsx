"use client";
import { DisputeList } from "@/components/admin/disputes/DisputeList";
import { ResolutionConsole } from "@/components/admin/disputes/ResolutionConsole";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { useDisputes, useDisputeDetail } from "@/hooks/useDisputes";
import { useAdminUiStore } from "@/store/adminUiStore";
import Link from "next/link";
import { Megaphone } from "lucide-react";

export default function AuditLogsPage() {
  const { selectedDisputeId, setSelectedDispute } = useAdminUiStore();
  const disputes = useDisputes();
  const detail = useDisputeDetail(selectedDisputeId);

  if (disputes.isLoading) return <PageSpinner />;

  const list = disputes.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">System Dispute Center</h1>
          <p className="text-sm text-gray-500">Active dispute resolution console</p>
        </div>
        <Link href="/admin/audit-logs/broadcast" className="flex items-center gap-2 rounded-xl bg-brand-magenta-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-magenta-600">
          <Megaphone className="h-4 w-4" /> Notification Broadcast
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5" style={{ minHeight: "70vh" }}>
        {/* Left: dispute list */}
        <div className="lg:col-span-2 overflow-y-auto space-y-2 pr-1" style={{ maxHeight: "70vh" }}>
          {list.length === 0
            ? <EmptyState title="No active disputes" description="All disputes have been resolved." />
            : <DisputeList disputes={list} selectedId={selectedDisputeId} onSelect={setSelectedDispute} />}
        </div>

        {/* Right: resolution console */}
        <div className="lg:col-span-3">
          {!selectedDisputeId ? (
            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed bg-white p-10 text-center text-gray-400">
              <div>
                <p className="text-sm font-medium">Select a dispute from the left panel</p>
                <p className="text-xs mt-1">to open the Resolution Console</p>
              </div>
            </div>
          ) : detail.isLoading ? (
            <PageSpinner />
          ) : detail.data ? (
            <ResolutionConsole dispute={detail.data} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
