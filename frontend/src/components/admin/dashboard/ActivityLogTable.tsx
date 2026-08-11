import { formatDateTime } from "@/lib/utils";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface LogEntry {
  id: string;
  createdAt: string;
  actorRole: string;
  description: string;
  actionCategory: string;
  securityHash: string;
}

// Each category gets a left accent bar + pill color, so scanning the log for
// (say) SUSPENSIONs among a page of APPROVALs is a glance, not a re-read of
// every row's text.
const CATEGORY_STYLE: Record<string, { pill: string; accent: string }> = {
  APPROVAL: { pill: "text-emerald-700 bg-emerald-50 ring-emerald-100", accent: "bg-emerald-400" },
  SUSPENSION: { pill: "text-red-700 bg-red-50 ring-red-100", accent: "bg-red-400" },
  DISPUTE: { pill: "text-amber-700 bg-amber-50 ring-amber-100", accent: "bg-amber-400" },
  BROADCAST: { pill: "text-pink-700 bg-pink-50 ring-pink-100", accent: "bg-pink-400" },
  AUTH: { pill: "text-gray-600 bg-gray-100 ring-gray-200", accent: "bg-gray-300" },
};
const CATEGORY_FALLBACK = { pill: "text-gray-500 bg-gray-100 ring-gray-200", accent: "bg-gray-300" };

export function ActivityLogTable({ entries }: { entries: LogEntry[] }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
      <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
        <h3 className="font-display text-sm font-bold text-gray-900">Recent Platform Events</h3>
        <Link href="/admin/notifications" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-purple-600 hover:underline">
          View All Activity
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50/60 text-xs text-gray-400">
              <th className="py-3 pl-6 pr-3 text-left font-semibold">Timestamp</th>
              <th className="py-3 px-3 text-left font-semibold">Actor</th>
              <th className="py-3 px-3 text-left font-semibold">Description</th>
              <th className="py-3 px-3 text-left font-semibold">Category</th>
              <th className="py-3 pl-3 pr-6 text-left font-semibold">Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {entries.map((e) => {
              const style = CATEGORY_STYLE[e.actionCategory] ?? CATEGORY_FALLBACK;
              return (
                <tr key={e.id} className="group relative transition-colors hover:bg-brand-purple-50/30">
                  <td className="relative py-3.5 pl-6 pr-3 text-xs text-gray-400 whitespace-nowrap">
                    <span className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full ${style.accent}`} />
                    {formatDateTime(e.createdAt)}
                  </td>
                  <td className="py-3.5 px-3 text-xs font-semibold text-gray-600">{e.actorRole ?? "System"}</td>
                  <td className="max-w-xs truncate py-3.5 px-3 text-xs text-gray-700">{e.description}</td>
                  <td className="py-3.5 px-3">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${style.pill}`}>
                      {e.actionCategory}
                    </span>
                  </td>
                  <td className="py-3.5 pl-3 pr-6 font-mono text-[10px] text-gray-300">{e.securityHash}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
