"use client";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Clock, AlertTriangle, FileText, Flag } from "lucide-react";

interface Applicant {
  id: string;
  name: string;
  area: string;
  onboardingStatus: string;
  onboardingStep: number;
  createdAt: string;
}

const TAG_CONFIG: Record<number, { label: string; color: string; icon: any }> = {
  1: { label: "Awaiting Docs", color: "bg-amber-100 text-amber-700", icon: FileText },
  2: { label: "Verification", color: "bg-blue-100 text-blue-700", icon: Clock },
  3: { label: "Portfolio", color: "bg-purple-100 text-purple-700", icon: FileText },
  4: { label: "Urgent", color: "bg-red-100 text-red-700", icon: AlertTriangle },
};

export function ApplicantQueueList({
  applicants,
  selectedId,
  onSelect,
}: {
  applicants: Applicant[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      {applicants.map((a) => {
        const tag = TAG_CONFIG[a.onboardingStep] ?? TAG_CONFIG[1];
        const Icon = tag.icon;
        return (
          <button
            key={a.id}
            onClick={() => onSelect(a.id)}
            className={cn(
              "w-full rounded-xl border bg-white p-4 text-left transition-all hover:border-brand-purple-300",
              selectedId === a.id && "border-brand-purple-500 ring-2 ring-brand-purple-100"
            )}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900">{a.name}</p>
                <p className="text-xs text-gray-400">{a.area || "Location not set"}</p>
              </div>
              <span className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold", tag.color)}>
                <Icon className="h-2.5 w-2.5" /> {tag.label}
              </span>
            </div>
            <p className="mt-2 text-[10px] text-gray-400">Applied: {formatDate(a.createdAt)}</p>
          </button>
        );
      })}
    </div>
  );
}
