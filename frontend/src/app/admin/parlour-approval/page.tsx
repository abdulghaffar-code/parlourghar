"use client";
import { useMemo, useState } from "react";
import { ApplicantQueueList, type Applicant } from "@/components/admin/approvals/ApplicantQueueList";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { useApprovalQueue } from "@/hooks/useApprovalQueue";
import { timeAgo } from "@/lib/utils";
import {
  CalendarClock, CheckSquare, Hourglass, Inbox, Search, Store,
} from "lucide-react";

const DAY_MS = 24 * 60 * 60 * 1000;

export default function ParlourApprovalPage() {
  const queue = useApprovalQueue();
  const [query, setQuery] = useState("");

  const all: Applicant[] = queue.data ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.area ?? "").toLowerCase().includes(q) ||
        (a.ownerName ?? "").toLowerCase().includes(q)
    );
  }, [all, query]);

  if (queue.isLoading) return <PageSpinner />;

  const weekCount = all.filter((a) => Date.now() - new Date(a.createdAt).getTime() < 7 * DAY_MS).length;
  const oldest = all.length ? all[0] : null; // queue is sorted by updatedAt asc

  const stats = [
    { icon: Hourglass, label: "Awaiting Review", value: all.length, tint: "bg-amber-50 text-amber-600", ring: "ring-amber-100" },
    { icon: CalendarClock, label: "Applied This Week", value: weekCount, tint: "bg-brand-purple-50 text-brand-purple-600", ring: "ring-brand-purple-100" },
    { icon: Inbox, label: "Oldest Request", value: oldest ? timeAgo(oldest.createdAt) : "—", tint: "bg-emerald-50 text-emerald-600", ring: "ring-emerald-100" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Parlour Approvals</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review registration requests, verify details, and whitelist parlours in one place.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-700">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
          {all.length} {all.length === 1 ? "request" : "requests"} in queue
        </span>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ icon: Icon, label, value, tint, ring }) => (
          <div
            key={label}
            className={`flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm ring-1 ring-transparent transition-shadow hover:shadow-md ${ring}`}
          >
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold text-gray-900">{value}</p>
              <p className="text-xs font-medium text-gray-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by parlour, area or owner…"
            className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm shadow-sm placeholder:text-gray-400 focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
          />
        </div>
        <p className="flex items-center gap-1.5 text-xs text-gray-400">
          <Store className="h-3.5 w-3.5" /> Approve instantly emails the parlour owner.
        </p>
      </div>

      {/* Queue cards */}
      {all.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white">
          <EmptyState
            icon={CheckSquare}
            title="No pending approvals"
            description="All parlour registration requests have been processed. New submissions will appear here."
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white">
          <EmptyState
            icon={Search}
            title="No matches"
            description={`Nothing found for "${query}". Try a different parlour, area or owner name.`}
          />
        </div>
      ) : (
        <ApplicantQueueList applicants={filtered} />
      )}
    </div>
  );
}
