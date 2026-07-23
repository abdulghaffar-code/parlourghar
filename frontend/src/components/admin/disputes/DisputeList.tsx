"use client";
import { formatDateTime } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Dispute {
  id: string;
  reasonTag: string;
  status: string;
  createdAt: string;
  salon: { name: string };
  client: { name: string };
}

const REASON_COLOR: Record<string, string> = {
  PAYMENT_ISSUE: "bg-red-100 text-red-700",
  NO_SHOW: "bg-amber-100 text-amber-700",
  SERVICE_QUALITY: "bg-orange-100 text-orange-700",
  CANCELLATION: "bg-blue-100 text-blue-700",
  OTHER: "bg-gray-100 text-gray-600",
};

export function DisputeList({
  disputes,
  selectedId,
  onSelect,
}: {
  disputes: Dispute[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {disputes.map((d) => (
        <button
          key={d.id}
          onClick={() => onSelect(d.id)}
          className={cn(
            "w-full rounded-xl border bg-white p-4 text-left transition-all hover:border-brand-purple-300",
            selectedId === d.id && "border-brand-purple-500 ring-2 ring-brand-purple-100"
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-gray-900">{d.salon.name}</p>
                <p className="text-xs text-gray-500">vs. {d.client.name}</p>
              </div>
            </div>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", REASON_COLOR[d.reasonTag] ?? REASON_COLOR.OTHER)}>
              {d.reasonTag.replace(/_/g, " ")}
            </span>
          </div>
          <p className="mt-2 text-[10px] text-gray-400">{formatDateTime(d.createdAt)}</p>
        </button>
      ))}
    </div>
  );
}
