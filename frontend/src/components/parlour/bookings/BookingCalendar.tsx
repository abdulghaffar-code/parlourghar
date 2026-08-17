"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types/parlour";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Local (not UTC) "YYYY-MM-DD" — avoids toISOString()'s timezone shift,
 * same helper as ui/date-picker.tsx uses. Exported so the bookings page can
 * filter by the exact same date key this calendar renders/selects. */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

interface BookingCalendarProps {
  bookings: Booking[];
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

/**
 * Month-grid calendar for the bookings board — every date with at least one
 * booking gets a dot under its number, and tapping a date filters the board
 * down to just that day (tapping the same date again clears the filter).
 * Purely a client-side view over the bookings already loaded for the page —
 * no separate API call.
 */
export function BookingCalendar({ bookings, selectedDate, onSelectDate }: BookingCalendarProps) {
  const [viewDate, setViewDate] = useState(() =>
    selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date()
  );

  const todayKey = toDateKey(new Date());

  // Bookings grouped by local calendar date.
  const countsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) {
      if (!b.slotTime) continue;
      const key = toDateKey(new Date(b.slotTime));
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [bookings]);

  const cells = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const leading = firstOfMonth.getDay(); // 0 = Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const out: { key: string; day: number }[] = [];
    for (let i = 0; i < leading; i++) out.push({ key: "", day: 0 });
    for (let day = 1; day <= daysInMonth; day++) {
      out.push({ key: toDateKey(new Date(year, month, day)), day });
    }
    return out;
  }, [viewDate]);

  const monthTotal = useMemo(() => {
    const prefix = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, "0")}`;
    let total = 0;
    for (const [key, count] of countsByDate) {
      if (key.startsWith(prefix)) total += count;
    }
    return total;
  }, [countsByDate, viewDate]);

  function selectDay(key: string) {
    onSelectDate(selectedDate === key ? null : key);
  }

  return (
    <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-bold text-gray-800">
          <CalendarDays className="h-4 w-4 text-brand-purple-600" />
          Booking Calendar
        </p>
        {selectedDate && (
          <button
            type="button"
            onClick={() => onSelectDate(null)}
            className="flex items-center gap-1 rounded-full bg-brand-purple-50 px-2.5 py-1 text-[11px] font-semibold text-brand-purple-700 transition-colors hover:bg-brand-purple-100"
          >
            <X className="h-3 w-3" /> Clear
          </button>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
          aria-label="Previous month"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-brand-purple-50 hover:text-brand-purple-700"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <p className="text-sm font-bold text-gray-800">
          {MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}
        </p>
        <button
          type="button"
          onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
          aria-label="Next month"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-brand-purple-50 hover:text-brand-purple-700"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wide text-gray-400">
        {WEEKDAYS.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((c, i) => {
          if (!c.key) return <span key={`blank-${i}`} />;
          const count = countsByDate.get(c.key) ?? 0;
          const hasBookings = count > 0;
          const selected = c.key === selectedDate;
          const isToday = c.key === todayKey;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => selectDay(c.key)}
              title={hasBookings ? `${count} booking${count > 1 ? "s" : ""}` : undefined}
              className={cn(
                "flex h-9 w-9 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-semibold transition-colors",
                selected
                  ? "bg-brand-purple-600 text-white shadow-sm"
                  : isToday
                    ? "text-brand-purple-700 ring-1 ring-brand-purple-200 hover:bg-brand-purple-50"
                    : "text-gray-700 hover:bg-brand-purple-50"
              )}
            >
              {c.day}
              <span
                className={cn(
                  "h-1 w-1 rounded-full",
                  hasBookings ? (selected ? "bg-white" : "bg-brand-magenta-500") : "bg-transparent"
                )}
              />
            </button>
          );
        })}
      </div>

      <p className="mt-3 flex items-center gap-1.5 border-t border-gray-100 pt-3 text-[11px] text-gray-400">
        <span className="h-1.5 w-1.5 rounded-full bg-brand-magenta-500" />
        {monthTotal} booking{monthTotal === 1 ? "" : "s"} this month
      </p>
    </div>
  );
}
