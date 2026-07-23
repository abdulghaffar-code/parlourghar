"use client";
import { formatTime, formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types/parlour";

const STATUS_STYLES: Record<string, string> = {
  CONFIRMED:     "bg-green-100 text-green-700",
  PENDING:       "bg-amber-100 text-amber-700",
  AWAITING_SLOT: "bg-blue-100 text-blue-700",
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
        <div key={b.id} className="flex items-stretch gap-4 rounded-2xl border bg-white p-4">
          {/* Time */}
          <div className="flex w-16 shrink-0 flex-col items-center justify-center">
            <span className="text-lg font-bold text-brand-purple-700">
              {formatTime(b.slotTime).split(" ")[0]}
            </span>
            <span className="text-[10px] text-gray-400 font-medium">
              {formatTime(b.slotTime).split(" ")[1]}
            </span>
          </div>

          {/* Info */}
          <div className="flex flex-1 items-center justify-between">
            <div>
              <p className="font-semibold text-gray-900">{b.serviceNames?.[0] ?? "Service"}</p>
              <div className="flex items-center gap-1 mt-1">
                <div className="h-4 w-4 rounded-full bg-gray-200 text-[8px] flex items-center justify-center">👤</div>
                <span className="text-xs text-gray-500">Client {b.clientName ?? "—"}</span>
              </div>
            </div>

            <button className="rounded-xl border border-brand-magenta-400 px-4 py-1.5 text-xs font-bold text-brand-magenta-500 hover:bg-brand-magenta-50 transition-colors">
              View Ledger
            </button>

            <div className="text-right">
              <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase", STATUS_STYLES[b.status])}>
                {STATUS_LABELS[b.status]}
              </span>
              {b.stylistName && (
                <div className="mt-1 flex items-center gap-1 justify-end">
                  <div className="h-4 w-4 rounded-full bg-gray-200 text-[8px] flex items-center justify-center">✂</div>
                  <span className="text-xs text-gray-500">Assistant {b.stylistName}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
