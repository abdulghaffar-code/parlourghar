"use client";
import { useState } from "react";
import { ApplicantQueueList } from "@/components/admin/approvals/ApplicantQueueList";
import { ApplicantDetailPanel } from "@/components/admin/approvals/ApplicantDetailPanel";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { useApprovalQueue, useApplicantDetail } from "@/hooks/useApprovalQueue";

const TABS = ["All Pending", "Awaiting Docs", "Flagged"];

export default function ParlourApprovalPage() {
  const [activeTab, setActiveTab] = useState("All Pending");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const queue = useApprovalQueue();
  const detail = useApplicantDetail(selectedId);

  if (queue.isLoading) return <PageSpinner />;

  const all = queue.data ?? [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Onboarding Approval Queue</h1>
        <p className="text-sm text-gray-500">
          {all.length} pending {all.length === 1 ? "applicant" : "applicants"} awaiting review
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5" style={{ minHeight: "70vh" }}>
        {/* Left: queue */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div className="flex gap-1 rounded-xl border bg-white p-1">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === t
                    ? "bg-brand-purple-600 text-white"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: "calc(70vh - 56px)" }}>
            {all.length === 0 ? (
              <EmptyState title="No pending applicants" description="All onboarding submissions are processed." />
            ) : (
              <ApplicantQueueList applicants={all} selectedId={selectedId} onSelect={setSelectedId} />
            )}
          </div>
        </div>

        {/* Right: detail */}
        <div className="lg:col-span-3 overflow-y-auto" style={{ maxHeight: "70vh" }}>
          {!selectedId ? (
            <div className="flex h-full items-center justify-center rounded-2xl border border-dashed bg-white p-10 text-center text-gray-400">
              <div>
                <p className="text-sm font-medium">Select an applicant from the queue</p>
                <p className="text-xs mt-1">to review their onboarding submission</p>
              </div>
            </div>
          ) : detail.isLoading ? (
            <PageSpinner />
          ) : detail.data ? (
            <ApplicantDetailPanel salon={detail.data} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
