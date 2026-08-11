"use client";
import { User, Scissors } from "lucide-react";
import { formatTime, formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types/parlour";

const STATUS_STYLES: Record<string, string> = {
  CONFIRMED:     "bg-green-100 text-green-700",
  PENDING:       "bg-amber-100 text-amber-700",
  AWAITING_SLOT: "bg-pink-100 text-pink-700",
  COMPLETED:     "bg-gray-100 text-gray-600",
  CANCELLED:     "bg-red-100 text-red-600",
};

const STATUS_LABELS: Record<string, string> = {
  CONFIRMED:     "CONFIRMED",
  PENDING:       "PENDING",
  AWAITING_SLOT: "NEXT SLOT",
  COMPLETED:     "COMPLETED",
  CANCELLED:     "CANCELLED",
};

interface ScheduleTimelineProps {
  bookings: Booking[];
}

export function ScheduleTimeline({ bookings }: ScheduleTimelineProps) {
  if (!bookings.length) {
    return (
      <p className="py-8 text-center text-sm text-gray-400">No appointments scheduled for today.</p>
    );
  }

  return (
    <div className="space-y-3">
      {bookings.map((b) => (
        <div key={b.id} className="flex items-stretch gap-4 rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-4">
          {/* Time */}
          <div className="flex w-16 shrink-0 flex-col items-center justify-center">
            <span className="text-lg font-semibold text-brand-purple-700">
              {formatTime(b.slotTime).split(" ")[0]}
            </span>
            <span className="text-[10px] text-gray-400 font-medium">
              {formatTime(b.slotTime).split(" ")[1]}
            </span>
          </div>

          {/* Info */}
          <div className="flex flex-1 items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-medium text-gray-900">{b.serviceNames?.[0] ?? "Service"}</p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <User className="h-3 w-3" />
                  {b.clientName ?? "—"}
                </span>
                {b.stylistName && (
                  <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                    · <Scissors className="h-3 w-3" />
                    {b.stylistName}
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase", STATUS_STYLES[b.status])}>
                {STATUS_LABELS[b.status]}
              </span>
              <span className="hidden text-xs font-semibold text-brand-magenta-500 sm:block">
                PKR {b.total.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
