"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Local (not UTC) "YYYY-MM-DD" — avoids toISOString()'s timezone shift. */
function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatDisplay(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
}

interface DatePickerProps {
  value: string; // "YYYY-MM-DD", "" = none selected
  onChange: (value: string) => void;
  min?: string; // "YYYY-MM-DD"
  placeholder?: string;
  className?: string;
}

/**
 * A click-to-open calendar picker replacing the native <input type="date">,
 * whose browser-default popup looks inconsistent across devices and is easy
 * to fat-finger. Dates before `min` are greyed out and unselectable.
 */
export function DatePicker({ value, onChange, min, placeholder = "Select a date…", className }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => parseDateKey(value || min || toDateKey(new Date())));
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  function openPicker() {
    setViewDate(parseDateKey(value || min || toDateKey(new Date())));
    setOpen(true);
  }

  const minKey = min ?? "";
  const todayKey = toDateKey(new Date());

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

  const canGoPrev = !minKey || `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, "0")}` > minKey.slice(0, 7);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPicker())}
        className={cn(
          "flex h-10 w-full items-center justify-between rounded-xl border border-input bg-white px-4 py-2 text-sm ring-offset-background focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100",
          !value && "text-muted-foreground",
          className
        )}
      >
        <span>{value ? formatDisplay(value) : placeholder}</span>
        <CalendarIcon className="h-4 w-4 shrink-0 text-brand-purple-500" />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-72 rounded-2xl border border-gray-100 bg-white p-3.5 shadow-xl">
          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-brand-purple-50 hover:text-brand-purple-700 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="text-sm font-bold text-gray-800">
              {MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}
            </p>
            <button
              type="button"
              onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-brand-purple-50 hover:text-brand-purple-700"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wide text-gray-400">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((c, i) => {
              if (!c.key) return <span key={`blank-${i}`} />;
              const disabled = Boolean(minKey && c.key < minKey);
              const selected = c.key === value;
              const isToday = c.key === todayKey;
              return (
                <button
                  key={c.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(c.key);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors",
                    disabled
                      ? "cursor-not-allowed text-gray-300"
                      : selected
                        ? "bg-brand-purple-600 text-white shadow-sm"
                        : isToday
                          ? "text-brand-purple-700 ring-1 ring-brand-purple-200 hover:bg-brand-purple-50"
                          : "text-gray-700 hover:bg-brand-purple-50"
                  )}
                >
                  {c.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
