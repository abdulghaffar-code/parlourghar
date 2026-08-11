"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminNotificationsApi } from "@/lib/api-client";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatDateTime } from "@/lib/utils";
import Link from "next/link";
import { Megaphone, Activity, BellRing, ShieldCheck, CheckCheck } from "lucide-react";

const CATEGORY_COLOR: Record<string, string> = {
  APPROVAL: "text-emerald-600 bg-emerald-50",
  SUSPENSION: "text-red-600 bg-red-50",
  BROADCAST: "text-pink-600 bg-pink-50",
  DISPUTE: "text-amber-600 bg-amber-50",
  AUTH: "text-gray-600 bg-gray-100",
};

export default function AdminNotificationsPage() {
  const qc = useQueryClient();
  const feed = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: () => adminNotificationsApi.getFeed().then((r) => r.data),
    refetchInterval: 15_000,
  });
  const markAllRead = useMutation({
    mutationFn: () => adminNotificationsApi.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-notifications"] }),
  });

  if (feed.isLoading) return <PageSpinner />;

  const data = feed.data ?? { activities: [], broadcasts: [], unreadPlatformAlerts: 0 };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Notifications</h1>
          <p className="mt-1 text-sm text-gray-500">Real-time system activities &amp; platform alerts</p>
        </div>
        <div className="flex items-center gap-3">
          {data.unreadPlatformAlerts > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="flex items-center gap-2 rounded-xl border border-brand-purple-200 bg-brand-purple-50 px-4 py-2 text-sm font-semibold text-brand-purple-700 shadow-sm transition-colors hover:bg-brand-purple-100 disabled:opacity-60"
            >
              <CheckCheck className="h-4 w-4" /> Mark all read
            </button>
          )}
          <Link
            href="/admin/notifications/broadcast"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple-600 to-brand-magenta-500 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-brand-purple-600/20 transition-all hover:shadow-md hover:shadow-brand-purple-600/30"
          >
            <Megaphone className="h-4 w-4" /> Send Broadcast
          </Link>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-purple-50">
            <Activity className="h-5 w-5 text-brand-purple-600" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">{data.activities.length}</p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Recent system activities</p>
        </div>
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pink-50">
            <Megaphone className="h-5 w-5 text-pink-600" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">{data.broadcasts.length}</p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Broadcasts sent</p>
        </div>
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50">
            <BellRing className="h-5 w-5 text-amber-600" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">{data.unreadPlatformAlerts}</p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Unread platform alerts</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* System activity feed */}
        <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <div className="border-b border-gray-100 px-5 py-4">
            <h3 className="text-sm font-bold text-gray-900">System Activity Feed</h3>
          </div>
          {data.activities.length === 0 ? (
            <div className="p-6">
              <EmptyState title="No activity yet" description="System events will appear here in real time." />
            </div>
          ) : (
            <ul className="divide-y divide-gray-50 max-h-[560px] overflow-y-auto">
              {data.activities.map((a: any) => (
                <li key={a.id} className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-brand-purple-50/30">
                  <span
                    className={`mt-0.5 shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ring-black/5 ${CATEGORY_COLOR[a.actionCategory] ?? "bg-gray-100 text-gray-500"}`}
                  >
                    {a.actionCategory}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-700">{a.description}</p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {a.actorRole ?? "System"} · {formatDateTime(a.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Broadcast history */}
        <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <div className="border-b border-gray-100 px-5 py-4">
            <h3 className="text-sm font-bold text-gray-900">Broadcast History</h3>
          </div>
          {data.broadcasts.length === 0 ? (
            <div className="p-6">
              <EmptyState title="No broadcasts yet" description="Broadcast alerts will appear here after they're sent." />
            </div>
          ) : (
            <ul className="divide-y divide-gray-50 max-h-[560px] overflow-y-auto">
              {data.broadcasts.map((b: any) => (
                <li key={b.id} className="px-5 py-3.5 transition-colors hover:bg-brand-purple-50/30">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-pink-50 px-2.5 py-1 text-[10px] font-bold text-pink-600 ring-1 ring-inset ring-pink-100">
                      {b.urgencyLevel}
                    </span>
                    <span className="text-[11px] text-gray-400">{formatDateTime(b.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-gray-700">{b.messageBody}</p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-400">
                    <ShieldCheck className="h-3 w-3" />
                    {b.targetAudience} {b.geoFocus ? `· ${b.geoFocus}` : ""} · by {b.sentByAdmin?.name ?? "Admin"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
