"use client";
import { Clock } from "lucide-react";
import { Switch } from "@/components/ui/switch";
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
      <SelectTrigger className="h-10 flex-1 gap-1.5 border-gray-200 bg-gray-50/60 text-sm font-medium text-gray-700 hover:border-brand-purple-300">
        <span className="flex items-center gap-1.5 truncate">
          <Clock className="h-3.5 w-3.5 shrink-0 text-brand-purple-400" />
          {label}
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
 * Shared day-by-day open/close editor used on both the onboarding
 * "Working Hours" step and the Settings page, so the two never drift.
 * Renders exactly one Off-day switch per row (the old inline version
 * rendered a second copy for every non-Sunday row once it was toggled
 * off) and swaps the native <select> for the app's styled Select.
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
              "flex flex-col gap-3 rounded-xl border px-4 py-3 transition-colors sm:flex-row sm:items-center",
              row.isOffDay ? "border-gray-100 bg-gray-50/60" : "border-gray-200 bg-white"
            )}
          >
            <span
              className={cn(
                "w-24 shrink-0 text-sm font-semibold",
                idx === 0 ? "text-brand-magenta-600" : "text-gray-700"
              )}
            >
              {day}
            </span>

            {row.isOffDay ? (
              <span className="flex-1 text-sm italic text-gray-400">Closed all day</span>
            ) : (
              <div className="flex flex-1 items-center gap-2">
                <TimeSelect value={row.openTime} onChange={(v) => onChange(idx, "openTime", v)} />
                <span className="shrink-0 text-xs font-medium text-gray-400">to</span>
                <TimeSelect value={row.closeTime} onChange={(v) => onChange(idx, "closeTime", v)} />
              </div>
            )}

            <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
              <span className="text-xs font-medium text-gray-500">{row.isOffDay ? "Off" : "Open"}</span>
              <Switch
                checked={row.isOffDay}
                onCheckedChange={(v) => onChange(idx, "isOffDay", v)}
                className="data-[state=checked]:bg-gray-400"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
