import { formatDateTime } from "@/lib/utils";
import Link from "next/link";

interface LogEntry {
  id: string;
  createdAt: string;
  actorRole: string;
  description: string;
  actionCategory: string;
  securityHash: string;
}

export function ActivityLogTable({ entries }: { entries: LogEntry[] }) {
  const categoryColor: Record<string, string> = {
    APPROVAL: "text-emerald-600 bg-emerald-50",
    SUSPENSION: "text-red-600 bg-red-50",
    DISPUTE: "text-amber-600 bg-amber-50",
    BROADCAST: "text-blue-600 bg-blue-50",
    COMMISSION: "text-purple-600 bg-purple-50",
    AUTH: "text-gray-600 bg-gray-100",
  };

  return (
    <div className="rounded-2xl border bg-white">
      <div className="flex items-center justify-between px-6 py-4 border-b">
        <h3 className="text-sm font-semibold text-gray-700">Recent Platform Events</h3>
        <Link href="/admin/audit-logs" className="text-xs text-brand-purple-600 hover:underline font-medium">
          View Full Audit →
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500">
              <th className="py-3 pl-6 pr-3 text-left font-medium">Timestamp</th>
              <th className="py-3 px-3 text-left font-medium">Actor</th>
              <th className="py-3 px-3 text-left font-medium">Description</th>
              <th className="py-3 px-3 text-left font-medium">Category</th>
              <th className="py-3 pl-3 pr-6 text-left font-medium">Hash</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {entries.map((e) => (
              <tr key={e.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="py-3 pl-6 pr-3 text-xs text-gray-400 whitespace-nowrap">{formatDateTime(e.createdAt)}</td>
                <td className="py-3 px-3 text-xs font-medium text-gray-600">{e.actorRole ?? "System"}</td>
                <td className="py-3 px-3 text-xs text-gray-700 max-w-xs truncate">{e.description}</td>
                <td className="py-3 px-3">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${categoryColor[e.actionCategory] ?? "bg-gray-100 text-gray-500"}`}>
                    {e.actionCategory}
                  </span>
                </td>
                <td className="py-3 pl-3 pr-6 font-mono text-[10px] text-gray-400">{e.securityHash}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
