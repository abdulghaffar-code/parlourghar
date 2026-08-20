"use client";
import { useEffect, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface DatePickerFieldProps {
  /** yyyy-mm-dd, or "" when nothing picked yet */
  value: string;
  onChange: (date: string) => void;
  /** Days of week (0 = Sunday … 6 = Saturday) the salon is closed on — those dates can't be picked. */
  closedWeekdays?: number[];
}

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

function toDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Custom calendar dropdown — replaces the native `<input type="date">`,
 * whose browser-default popup only opens if you click the tiny calendar
 * icon and looks completely different per browser/OS. This opens the whole
 * row, renders a real month grid, and greys out/blocks every date before
 * today so a past date can never be picked.
 */
export function DatePickerField({ value, onChange, closedWeekdays = [] }: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toDateKey(today);

  const selected = value ? new Date(`${value}T00:00:00`) : null;
  const [viewMonth, setViewMonth] = useState(selected ?? today);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  // The calendar renders `position: absolute`, so opening it never grows the
  // wizard's own scrollable body — inside the booking modal's limited height,
  // it could open mostly (or fully) below the visible area with nothing
  // pushing it into view, leaving the whole grid reachable only by manually
  // scrolling the modal first. Scroll it into view the instant it opens so
  // every date is visible and clickable right away.
  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      popupRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

  const cells: (Date | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];

  function selectDay(d: Date) {
    if (toDateKey(d) < todayKey) return; // belt-and-suspenders — the button is disabled too
    if (closedWeekdays.includes(d.getDay())) return; // salon is closed that day of the week
    onChange(toDateKey(d));
    setOpen(false);
  }

  const label = selected
    ? selected.toLocaleDateString("en-PK", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : "Select a date";

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border bg-white px-4 py-3.5 text-left text-sm transition-colors",
          open ? "border-[#B8536B] ring-2 ring-[#B8536B]/20" : "border-gray-200 hover:border-[#B8536B]/40"
        )}
      >
        <Calendar className="h-4 w-4 shrink-0 text-[#B8536B]" />
        <span className={value ? "font-semibold text-gray-900" : "text-black"}>{label}</span>
      </button>

      {open && (
        // Deliberately normal document flow, not `absolute` — an absolutely
        // positioned popup never contributes to its ancestors' height, so
        // opening it inside the booking wizard's modal (which sizes itself
        // to content, capped at 92vh) left the calendar's own bottom rows
        // clipped/only reachable by scrolling, with nothing visibly growing
        // to fit it. Occupying real space instead lets the modal grow to
        // show the whole month at once, the same way the rest of the wizard
        // already resizes per step.
        <div
          ref={popupRef}
          className="relative z-20 mt-2 w-full animate-in fade-in-0 slide-in-from-top-1 rounded-2xl border border-gray-100 bg-white p-3 shadow-2xl duration-200 sm:p-4"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
              disabled={isCurrentMonth}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="text-sm font-bold text-gray-900">
              {viewMonth.toLocaleDateString("en-PK", { month: "long", year: "numeric" })}
            </p>
            <button
              type="button"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-y-1 text-center text-[11px] font-semibold text-gray-400">
            {WEEKDAY_LABELS.map((w, i) => (
              <div key={i}>{w}</div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-y-1">
            {cells.map((d, i) => {
              if (!d) return <div key={i} />;
              const key = toDateKey(d);
              const isPast = key < todayKey;
              const isClosed = closedWeekdays.includes(d.getDay());
              const isDisabled = isPast || isClosed;
              const isToday = key === todayKey;
              const isSelected = value === key;
              return (
                <div key={i} className="flex items-center justify-center">
                  <button
                    type="button"
                    disabled={isDisabled}
                    title={isClosed && !isPast ? "Salon is closed on this day" : undefined}
                    onClick={() => selectDay(d)}
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full text-sm transition-colors sm:h-9 sm:w-9",
                      isDisabled && "cursor-not-allowed text-gray-300 line-through",
                      !isDisabled && !isSelected && "text-gray-700 hover:bg-[#FBF1F3]",
                      isToday && !isSelected && "font-semibold text-[#B8536B] ring-1 ring-[#B8536B]/50",
                      isSelected &&
                        "bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] font-bold text-white shadow-md shadow-[#B8536B]/30"
                    )}
                  >
                    {d.getDate()}
                  </button>
                </div>
              );
            })}
          </div>

          <p className="mt-3 border-t border-gray-100 pt-3 text-center text-[11px] text-gray-400">
            {closedWeekdays.length > 0
              ? "Past dates and days the salon is closed are unavailable."
              : "Past dates are unavailable. Pick today or any day ahead."}
          </p>
        </div>
      )}
    </div>
  );
}
