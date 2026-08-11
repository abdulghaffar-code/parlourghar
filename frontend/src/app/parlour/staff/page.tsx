"use client";
import { useMemo, useState, useRef, useEffect } from "react";
import { Plus, Zap, CalendarDays, X, Check, ChevronDown } from "lucide-react";
import { useStaffList, useStaffSchedule, useCreateStaff } from "@/hooks/useStaffRoster";
import { useQuery } from "@tanstack/react-query";
import { servicesApi } from "@/lib/api-client";
import { cn, getInitials, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToastStore } from "@/store/toastStore";
import type { Staff, StaffSchedule } from "@/types/parlour";
import type { ParlourService } from "@/types/parlour";

const STATUS_CONFIG = {
  OCCUPIED:  { label: "Occupied",          badgeClass: "bg-green-50 border border-green-300 text-green-700" },
  AVAILABLE: { label: "Available & Free on Bench", badgeClass: "bg-pink-50 border border-pink-300 text-pink-700" },
  ON_BREAK:  { label: "On Lunch/Break",    badgeClass: "bg-amber-50 border border-amber-300 text-amber-700" },
};

const TASK_COLORS: Record<string, string> = {
  "Styling & Bridal": "bg-brand-purple-500",
  "Technical (Color/Skin)": "bg-pink-500",
  "Unavailable": "bg-amber-500",
  "Simple Mehndi": "bg-brand-gold-500",
};

const DEFAULT_TASK_COLOR = "bg-brand-magenta-500";

const HOURS = ["10 AM", "11 AM", "12 PM", "01 PM", "02 PM", "03 PM", "04 PM"];
const HOUR_START = 10;

function hourOf(time: string): number {
  // Defensive: backend may return "10:00", "10:00:00", or a full ISO datetime.
  const timePart = time.includes("T") ? time.split("T")[1] : time;
  const [h, m] = timePart.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) + (Number.isFinite(m) ? m : 0) / 60;
}

/** Multi-select dropdown for assigning services/roles to staff. */
function ServiceMultiSelect({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [customRole, setCustomRole] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch active services from the parlour
  const { data: services } = useQuery<ParlourService[]>({
    queryKey: ["services"],
    queryFn: () => servicesApi.list().then((r) => r.data),
  });

  const serviceNames = useMemo(() => {
    return (services ?? []).map((s) => s.name);
  }, [services]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggle(name: string) {
    if (selected.includes(name)) {
      onChange(selected.filter((s) => s !== name));
    } else {
      onChange([...selected, name]);
    }
  }

  function addCustom() {
    const role = customRole.trim();
    if (role && !selected.includes(role)) {
      onChange([...selected, role]);
      setCustomRole("");
    }
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm text-left focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100 bg-white"
      >
        <span className={cn("truncate", !selected.length && "text-gray-400")}>
          {selected.length ? `${selected.length} service(s) assigned` : "Select services / roles…"}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-gray-400 transition-transform", open && "rotate-180")} />
      </button>

      {/* Selected tags */}
      {selected.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selected.map((s) => (
            <span key={s} className="inline-flex items-center gap-1 rounded-full bg-brand-purple-100 px-2.5 py-1 text-xs font-medium text-brand-purple-700">
              {s}
              <button type="button" onClick={() => toggle(s)} className="hover:text-red-500 transition-colors">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-xl border border-brand-magenta-100 bg-white shadow-xl">
          {/* Custom role input */}
          <div className="sticky top-0 border-b bg-white p-2">
            <div className="flex items-center gap-2">
              <input
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }}
                placeholder="Add custom role…"
                className="min-w-0 flex-1 rounded-lg border px-3 py-1.5 text-xs outline-none focus:border-brand-purple-400"
              />
              <button
                type="button"
                onClick={addCustom}
                className="shrink-0 rounded-lg bg-brand-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-purple-700"
              >
                Add
              </button>
            </div>
          </div>

          {serviceNames.length === 0 ? (
            <p className="px-4 py-4 text-center text-xs text-gray-400">
              No services found. Add services first, or type a custom role above.
            </p>
          ) : (
            serviceNames.map((name) => {
              const isChecked = selected.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => toggle(name)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-brand-purple-50",
                    isChecked && "bg-brand-purple-50"
                  )}
                >
                  <div className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    isChecked ? "border-brand-purple-500 bg-brand-purple-500 text-white" : "border-gray-300"
                  )}>
                    {isChecked && <Check className="h-3 w-3" />}
                  </div>
                  <span className="text-left">{name}</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function AddStaffDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pushToast = useToastStore((s) => s.push);
  const createStaff = useCreateStaff();
  const [name, setName] = useState("");
  const [assignedServices, setAssignedServices] = useState<string[]>([]);

  function submit() {
    if (!name.trim()) {
      pushToast({ variant: "error", title: "Name required", description: "Please enter the staff member's full name." });
      return;
    }
    if (assignedServices.length === 0) {
      pushToast({ variant: "error", title: "Role required", description: "Please assign at least one service or role." });
      return;
    }
    createStaff.mutate(
      { name: name.trim(), title: assignedServices.join(", "), assignedServices },
      {
        onSuccess: () => {
          pushToast({ variant: "success", title: "Staff added", description: `${name} has been added to your roster.` });
          setName("");
          setAssignedServices([]);
          onClose();
        },
        onError: () => {
          pushToast({ variant: "error", title: "Failed to add staff", description: "Something went wrong. Please try again." });
        },
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Staff Member</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Staff Full Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ayesha Khan"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Role / Assigned Services</Label>
            <p className="mb-1.5 text-xs text-gray-400">Select from your active services or add custom roles</p>
            <ServiceMultiSelect
              selected={assignedServices}
              onChange={setAssignedServices}
            />
          </div>
          <div className="flex gap-3 pt-1">
            <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button variant="magenta" className="flex-1" onClick={submit} disabled={createStaff.isPending}>
              {createStaff.isPending ? "Adding…" : "Add Staff"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function StaffPage() {
  const [addOpen, setAddOpen] = useState(false);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const { data: staff } = useStaffList();
  const { data: schedule } = useStaffSchedule(today);
  const list: Staff[] = (staff as Staff[] | undefined) ?? [];
  const scheduleList: StaffSchedule[] = (schedule as StaffSchedule[] | undefined) ?? [];

  const stats = useMemo(() => {
    const total = list.length;
    const occupied = list.filter((s) => s.status === "OCCUPIED").length;
    const available = list.filter((s) => s.status === "AVAILABLE").length;
    const onBreak = list.filter((s) => s.status === "ON_BREAK").length;
    const capacity = total ? Math.round((occupied / total) * 100) : 0;
    return { total, occupied, available, onBreak, capacity };
  }, [list]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-purple-700">Stylists &amp; Assistant Rosters</h1>
          <p className="text-sm text-gray-500">Manage workloads, prevent over-scheduling, and optimize salon floor efficiency.</p>
        </div>
        <Button variant="default" className="gap-2" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add New Staff Member
        </Button>
      </div>

      {/* Efficiency stats — computed from live roster */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Total Staff</p>
          <p className="mt-1 text-3xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Available</p>
          <p className="mt-1 text-3xl font-bold text-green-600">{stats.available}</p>
        </div>
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">On Duty (Busy)</p>
          <p className="mt-1 text-3xl font-bold text-brand-purple-600">{stats.occupied}</p>
        </div>
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">On Break</p>
          <p className="mt-1 text-3xl font-bold text-amber-600">{stats.onBreak}</p>
        </div>
      </div>

      {/* Optimization tip */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-purple-600 to-brand-purple-500 p-5 text-white shadow-md shadow-brand-purple-500/20">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="h-4 w-4" />
          <span className="font-bold text-sm">Optimization Tip</span>
        </div>
        <p className="text-sm text-white/90">
          {stats.capacity >= 70
            ? "Your floor is busy — consider staggering breaks outside peak hours to keep capacity high."
            : "You have free capacity right now. Promote walk-in availability to boost revenue during off-peak slots."}
        </p>
      </div>

      {/* Live Staff Status */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-semibold text-gray-700">Live Staff Status</span>
        </div>
        {list.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-400">
            No staff members yet. Click &ldquo;Add New Staff Member&rdquo; to build your roster.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {list.map((s) => {
              const cfg = STATUS_CONFIG[s.status];
              return (
                <div key={s.id} className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5 transition-shadow hover:shadow-md">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-12 w-12 rounded-full bg-brand-purple-100 flex items-center justify-center text-sm font-bold text-brand-purple-700">
                      {getInitials(s.name)}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{s.name}</p>
                      <p className="text-xs text-gray-500">{s.title}</p>
                    </div>
                  </div>
                  <div className={cn("rounded-xl px-3 py-2 text-sm font-medium", cfg.badgeClass)}>
                    {cfg.label}
                    {s.status === "OCCUPIED" && s.currentBookingId && (
                      <p className="text-xs mt-0.5">Booking ID: {s.currentBookingId}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Resource Timeline — real schedule data */}
      <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-brand-purple-600">
            <CalendarDays className="h-4 w-4" />
            <span className="font-semibold text-sm">Consolidated Resource Timeline</span>
          </div>
          <span className="rounded-lg bg-brand-purple-50 px-3 py-1 text-sm font-medium text-brand-purple-700">
            {formatDate(today)}
          </span>
        </div>

        {list.length === 0 || scheduleList.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-gray-400">
            No shifts scheduled for today.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              {/* Header row */}
              <div className="grid grid-cols-[140px_repeat(7,1fr)] gap-1">
                <div />
                {HOURS.map((h) => (
                  <div key={h} className="py-2 text-center text-xs font-medium text-gray-500">{h}</div>
                ))}
              </div>

              {/* Staff rows */}
              <div className="space-y-2">
                {list.map((s) => {
                  const shifts = scheduleList.filter((sc) => sc.staffId === s.id);
                  return (
                    <div key={s.id} className="grid grid-cols-[140px_repeat(7,1fr)] items-center gap-1 rounded-xl bg-brand-cream-100/60 p-1.5">
                      <div className="truncate px-2 text-sm font-semibold text-gray-800">{s.name}</div>
                      {shifts.length === 0 ? (
                        <div className="col-span-7 text-center text-xs text-gray-400">No shifts</div>
                      ) : (
                        <div className="col-span-7 grid grid-cols-7 gap-1">
                          {shifts.map((sc, i) => {
                            // Round to whole grid slots — CSS grid requires integer
                            // line numbers, so half-hour shifts must snap to slots.
                            const start = hourOf(sc.startTime) - HOUR_START;
                            const end = hourOf(sc.endTime) - HOUR_START;
                            const colStart = Math.max(Math.floor(start) + 1, 1);
                            const colEnd = Math.min(Math.ceil(end) + 1, 8);
                            return (
                              <div
                                key={`${sc.id}-${i}`}
                                className={cn(
                                  "rounded-md px-1 py-1 text-center text-[10px] font-semibold text-white",
                                  TASK_COLORS[sc.taskType] ?? DEFAULT_TASK_COLOR
                                )}
                                style={{ gridColumn: `${colStart} / ${colEnd}` }}
                                title={`${sc.startTime}–${sc.endTime} · ${sc.taskType}`}
                              >
                                {sc.taskType}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {Object.entries(TASK_COLORS).map(([label, cls]) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className={cn("h-3 w-3 rounded", cls)} />
              <span className="text-xs text-gray-500">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <AddStaffDialog open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
