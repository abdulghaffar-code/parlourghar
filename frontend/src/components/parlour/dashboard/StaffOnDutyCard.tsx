import { cn, getInitials } from "@/lib/utils";
import Image from "next/image";
import type { Staff } from "@/types/parlour";

const STATUS_CONFIG = {
  OCCUPIED:  { label: "BUSY",  color: "text-red-500 bg-red-50" },
  AVAILABLE: { label: "READY", color: "text-green-600 bg-green-50" },
  ON_BREAK:  { label: "BREAK", color: "text-amber-600 bg-amber-50" },
};

interface StaffOnDutyCardProps {
  staff: Staff;
}

export function StaffOnDutyCard({ staff }: StaffOnDutyCardProps) {
  const cfg = STATUS_CONFIG[staff.status];

  return (
    <div className="flex items-center gap-3 rounded-xl border border-brand-magenta-100 bg-white shadow-soft p-4">
      {staff.avatarUrl ? (
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full">
          <Image src={staff.avatarUrl} alt={staff.name} fill sizes="40px" className="object-cover" />
        </div>
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-purple-100 text-xs font-semibold text-brand-purple-700">
          {getInitials(staff.name)}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{staff.name}</p>
        <span className={cn("mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase", cfg.color)}>
          {cfg.label}
        </span>
      </div>
    </div>
  );
}
