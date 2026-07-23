"use client";
import { useState } from "react";
import { Plus, Zap } from "lucide-react";
import { useStaffList, useStaffSchedule } from "@/hooks/useStaffRoster";
import { cn, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Staff } from "@/types/parlour";

const MOCK_STAFF: Staff[] = [
  { id: "1", salonId: "s1", name: "Sana Tariq",  title: "Senior Bridal & Hair Consultant", status: "OCCUPIED",  currentBookingId: "PG-8924" },
  { id: "2", salonId: "s1", name: "Fatima Noor", title: "Traditional Henna Expert",        status: "AVAILABLE" },
  { id: "3", salonId: "s1", name: "Mariam Khan", title: "Facial Therapist & Esthetician",  status: "ON_BREAK" },
];

const STATUS_CONFIG = {
  OCCUPIED:  { label: "Occupied",          badgeClass: "bg-green-50 border border-green-300 text-green-700",  actionLabel: "View Day Schedule",         actionClass: "border border-brand-purple-500 text-brand-purple-600 hover:bg-brand-purple-50" },
  AVAILABLE: { label: "Available & Free on Bench", badgeClass: "bg-blue-50 border border-blue-300 text-blue-700", actionLabel: "Assign to Pending Sitting", actionClass: "bg-brand-purple-600 text-white hover:bg-brand-purple-700" },
  ON_BREAK:  { label: "On Lunch/Break",    badgeClass: "bg-amber-50 border border-amber-300 text-amber-700",  actionLabel: "View Day Schedule",         actionClass: "border border-brand-purple-500 text-brand-purple-600 hover:bg-brand-purple-50" },
};

const TASK_COLORS: Record<string, string> = {
  "Styling & Bridal": "bg-brand-purple-200 text-brand-purple-800",
  "Technical (Color/Skin)": "bg-pink-200 text-pink-800",
  "Unavailable": "bg-amber-200 text-amber-800",
  "Simple Mehndi": "bg-blue-100 text-blue-700",
};

const HOURS = ["10 AM", "11 AM", "12 PM", "01 PM", "02 PM", "03 PM", "04 PM"];

const MOCK_SCHEDULE = [
  { staffId: "1", name: "Sana Tariq",  initials: "ST", color: "bg-brand-purple-100", tasks: [{ start: 0, span: 2.5, label: "Bridal Prep #82", type: "Styling & Bridal" }, { start: 4, span: 1, label: "Hair Coloring Session", type: "Technical (Color/Skin)" }] },
  { staffId: "2", name: "Fatima Noor", initials: "FN", color: "bg-green-100",        tasks: [{ start: 1, span: 0.5, label: "Simple Mehndi", type: "Simple Mehndi" }] },
  { staffId: "3", name: "Mariam Khan", initials: "MK", color: "bg-gray-100",         tasks: [{ start: 3, span: 1, label: "Lunch Break", type: "Unavailable" }, { start: 4, span: 2, label: "Deep Cleansing Facial", type: "Styling & Bridal" }] },
];

export default function StaffPage() {
  const { data: staff } = useStaffList();
  const list: Staff[] = (staff as Staff[] | undefined) ?? MOCK_STAFF;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-purple-700">Stylists &amp; Assistant Rosters</h1>
          <p className="text-sm text-gray-500">Manage workloads, prevent over-scheduling, and optimize salon floor efficiency.</p>
        </div>
        <Button variant="default" className="gap-2">
          <Plus className="h-4 w-4" /> Add New Staff Member
        </Button>
      </div>

      {/* Efficiency Engine */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border bg-white p-6">
          <p className="mb-4 text-sm font-semibold text-brand-purple-600">Daily Efficiency Engine</p>
          <div className="flex items-center gap-8">
            <div><p className="text-4xl font-bold text-brand-magenta-500">84%</p><p className="text-xs text-gray-500 mt-0.5">Capacity Utilized</p></div>
            <div><p className="text-4xl font-bold text-gray-900">12</p><p className="text-xs text-gray-500 mt-0.5">Pending Tasks</p></div>
            <div><p className="text-4xl font-bold text-green-600">0</p><p className="text-xs text-gray-500 mt-0.5">Double Bookings</p></div>
          </div>
        </div>
        <div className="rounded-2xl bg-brand-magenta-500 p-5 text-white">
          <div className="flex items-center gap-2 mb-2"><Zap className="h-4 w-4" /><span className="font-bold text-sm">Optimization Tip</span></div>
          <p className="text-sm text-white/90">&ldquo;Henna Experts are currently under-utilized. Consider offering a &lsquo;Flash Henna&rsquo; add-on for walk-in clients to boost revenue.&rdquo;</p>
          <button className="mt-3 text-xs font-semibold underline text-white/80">View Recommendations</button>
        </div>
      </div>

      {/* Live Staff Status */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-semibold text-gray-700">Live Staff Status</span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {list.map((s) => {
            const cfg = STATUS_CONFIG[s.status];
            return (
              <div key={s.id} className="rounded-2xl border bg-white p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-12 w-12 rounded-full bg-brand-purple-100 flex items-center justify-center text-sm font-bold text-brand-purple-700">
                    {getInitials(s.name)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-500">{s.title}</p>
                  </div>
                </div>

                <div className={cn("rounded-xl px-3 py-2 text-sm font-medium mb-3", cfg.badgeClass)}>
                  {cfg.label}
                  {s.status === "OCCUPIED" && s.currentBookingId && (
                    <p className="text-xs mt-0.5">Booking ID: {s.currentBookingId} until 04:00 PM</p>
                  )}
                  {s.status === "ON_BREAK" && (
                    <p className="text-xs mt-0.5 text-gray-500">Returning at 02:30 PM</p>
                  )}
                </div>

                <button className={cn("w-full rounded-xl py-2 text-sm font-semibold transition-colors", cfg.actionClass)}>
                  {cfg.actionLabel}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Resource Timeline */}
      <div className="rounded-2xl border bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-brand-purple-600">
            <span className="text-sm">📋</span>
            <span className="font-semibold text-sm">Consolidated Resource Timeline</span>
          </div>
          <div className="flex items-center gap-2">
            <button className="rounded-lg border px-2 py-1 text-sm">‹</button>
            <span className="text-sm font-medium">Today, Oct 24</span>
            <button className="rounded-lg border px-2 py-1 text-sm">›</button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr>
                <th className="w-32 py-2 text-left text-sm font-semibold text-gray-700">Staff Name</th>
                {HOURS.map((h) => <th key={h} className="py-2 text-center text-xs font-medium text-gray-500">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y">
              {MOCK_SCHEDULE.map((row) => (
                <tr key={row.staffId}>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <div className={cn("flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold", row.color)}>
                        {row.initials}
                      </div>
                      <span className="text-sm font-medium text-gray-700">{row.name}</span>
                    </div>
                  </td>
                  {HOURS.map((_, hIdx) => {
                    const task = row.tasks.find((t) => Math.floor(t.start) === hIdx);
                    return (
                      <td key={hIdx} className="relative py-2 px-0.5">
                        {task && (
                          <div className={cn("rounded-lg px-2 py-1 text-[11px] font-medium truncate", TASK_COLORS[task.type] ?? "bg-gray-100 text-gray-700")}>
                            {task.label}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="mt-3 flex items-center gap-4">
          {Object.entries(TASK_COLORS).slice(0, 3).map(([label, cls]) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className={cn("h-3 w-3 rounded", cls)} />
              <span className="text-xs text-gray-500">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
