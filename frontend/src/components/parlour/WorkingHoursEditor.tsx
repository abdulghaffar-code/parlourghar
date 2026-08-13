"use client";
import { Clock } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Half-hour slots from 8:00 AM to 10:00 PM. */
export const TIMES = Array.from({ length: 29 }, (_, i) => {
  const totalMins = 8 * 60 + i * 30;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const period = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return {
    value: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    label: `${h12}:${String(m).padStart(2, "0")} ${period}`,
  };
});

export interface HoursRow {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isOffDay: boolean;
}

function TimeSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const label = TIMES.find((t) => t.value === value)?.label ?? value;
  return (
    <Select value={value} onValueChange={onChange}>
      {/* min-w-0 lets this shrink instead of overflowing the row on a
          narrow card — the label inside truncates first. */}
      <SelectTrigger className="h-9 min-w-0 flex-1 gap-1.5 border-gray-200 bg-gray-50/60 text-sm font-medium text-gray-700 hover:border-brand-purple-300">
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <Clock className="h-3.5 w-3.5 shrink-0 text-brand-purple-400" />
          <span className="truncate">{label}</span>
        </span>
      </SelectTrigger>
      <SelectContent className="max-h-64">
        {TIMES.map((t) => (
          <SelectItem key={t.value} value={t.value}>
            {t.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Compact Open/Closed segmented control — two explicit, self-labeled
 * buttons instead of a bare Switch (which needed an adjacent "Off/Open"
 * text label to read unambiguously, and was the source of an earlier bug
 * where a stray second Switch rendered on non-Sunday rows).
 */
function OpenClosedToggle({ isOffDay, onChange }: { isOffDay: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="inline-flex shrink-0 rounded-full bg-gray-100 p-0.5">
      <button
        type="button"
        onClick={() => onChange(false)}
        aria-pressed={!isOffDay}
        className={cn(
          "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
          !isOffDay ? "bg-white text-brand-purple-700 shadow-sm" : "text-gray-400 hover:text-gray-600"
        )}
      >
        Open
      </button>
      <button
        type="button"
        onClick={() => onChange(true)}
        aria-pressed={isOffDay}
        className={cn(
          "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
          isOffDay ? "bg-white text-gray-700 shadow-sm" : "text-gray-400 hover:text-gray-600"
        )}
      >
        Off
      </button>
    </div>
  );
}

/**
 * Shared day-by-day open/close editor used on both the onboarding
 * "Working Hours" step and the Settings page, so the two never drift.
 *
 * Redesigned as a day-card list: the day name + Open/Closed toggle always
 * sit on their own compact row (small, fixed-size pieces that never fight
 * each other for space), and the time range — the one part with real width
 * needs — gets its own row underneath only when the day is open. That
 * structure is what actually prevents overflow on a narrow card, rather
 * than trying to cram day + two time pickers + a toggle onto one line and
 * hoping there's room.
 */
export function WorkingHoursEditor({
  hours,
  onChange,
}: {
  hours: HoursRow[];
  onChange: (idx: number, field: "openTime" | "closeTime" | "isOffDay", value: string | boolean) => void;
}) {
  return (
    <div className="space-y-2.5">
      {DAYS.map((day, idx) => {
        const row = hours[idx];
        if (!row) return null;
        return (
          <div
            key={day}
            className={cn(
              "rounded-2xl border p-3.5 transition-colors",
              row.isOffDay ? "border-gray-100 bg-gray-50/60" : "border-brand-purple-100/70 bg-white shadow-sm"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className={cn(
                  "text-sm font-semibold",
                  idx === 0 ? "text-brand-magenta-600" : "text-gray-800"
                )}
              >
                {day}
              </span>
              <OpenClosedToggle isOffDay={row.isOffDay} onChange={(v) => onChange(idx, "isOffDay", v)} />
            </div>

            {row.isOffDay ? (
              <p className="mt-2 text-xs italic text-gray-400">Closed all day</p>
            ) : (
              // Stacked on mobile — two full-width time pickers side by side
              // get too cramped to read on a narrow phone; from sm: up
              // there's enough room to sit them in a row again.
              <div className="mt-3 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                <TimeSelect value={row.openTime} onChange={(v) => onChange(idx, "openTime", v)} />
                <span className="shrink-0 self-center text-xs font-medium text-gray-400 sm:text-sm sm:text-gray-300">to</span>
                <TimeSelect value={row.closeTime} onChange={(v) => onChange(idx, "closeTime", v)} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
