"use client";
import { useMemo, useState, useRef, useEffect } from "react";
import { Plus, Zap, CalendarDays, X, Check, ChevronDown, Pencil, Trash2 } from "lucide-react";
import { useStaffList, useStaffSchedule, useCreateStaff, useUpdateStaff, useDeleteStaff } from "@/hooks/useStaffRoster";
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
  // Selections are staged here while the dropdown is open and only
  // committed to the parent (via onChange) when "Add Selected" is
  // pressed (or the dropdown is dismissed) — checking a box used to call
  // onChange immediately, which read as "it adds itself" with no chance
  // to pick several services before committing.
  const [draft, setDraft] = useState<string[]>(selected);
  const [customRole, setCustomRole] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // Fetch active services from the parlour
  const { data: services } = useQuery<ParlourService[]>({
    queryKey: ["services"],
    queryFn: () => servicesApi.list().then((r) => r.data),
  });

  const serviceNames = useMemo(() => {
    return (services ?? []).map((s) => s.name);
  }, [services]);

  function openDropdown() {
    setDraft(selected);
    setCustomRole("");
    setOpen(true);
  }

  function commitAndClose() {
    onChange(draftRef.current);
    setOpen(false);
  }

  // Close (and commit whatever was staged) on outside click.
  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        commitAndClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function toggleDraft(name: string) {
    setDraft((d) => (d.includes(name) ? d.filter((s) => s !== name) : [...d, name]));
  }

  function addCustomToDraft() {
    const role = customRole.trim();
    if (role && !draft.includes(role)) {
      setDraft((d) => [...d, role]);
      setCustomRole("");
    }
  }

  /** Remove an already-committed tag directly — independent of the staging dropdown. */
  function removeCommitted(name: string) {
    onChange(selected.filter((s) => s !== name));
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => (open ? commitAndClose() : openDropdown())}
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
              <button type="button" onClick={() => removeCommitted(s)} className="hover:text-red-500 transition-colors">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 flex max-h-80 flex-col overflow-hidden rounded-xl border border-brand-magenta-100 bg-white shadow-xl">
          <div className="max-h-56 overflow-y-auto">
            {/* Custom role input */}
            <div className="sticky top-0 border-b bg-white p-2">
              <div className="flex items-center gap-2">
                <input
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomToDraft(); } }}
                  placeholder="Add custom role…"
                  className="min-w-0 flex-1 rounded-lg border px-3 py-1.5 text-xs outline-none focus:border-brand-purple-400"
                />
                <button
                  type="button"
                  onClick={addCustomToDraft}
                  className="shrink-0 rounded-lg bg-brand-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-purple-700"
                >
                  +
                </button>
              </div>
            </div>

            {serviceNames.length === 0 && draft.length === 0 ? (
              <p className="px-4 py-4 text-center text-xs text-gray-400">
                No services found. Add services first, or type a custom role above.
              </p>
            ) : (
              <>
                {serviceNames.map((name) => {
                  const isChecked = draft.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleDraft(name)}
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
                })}
                {/* Custom roles typed in above that aren't part of the salon's service list */}
                {draft.filter((d) => !serviceNames.includes(d)).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleDraft(name)}
                    className="flex w-full items-center gap-3 bg-brand-purple-50 px-4 py-2.5 text-sm transition-colors hover:bg-brand-purple-100"
                  >
                    <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-brand-purple-500 bg-brand-purple-500 text-white">
                      <Check className="h-3 w-3" />
                    </div>
                    <span className="text-left">{name}</span>
                    <span className="ml-auto shrink-0 text-[10px] font-semibold uppercase tracking-wide text-brand-purple-400">Custom</span>
                  </button>
                ))}
              </>
            )}
          </div>

          {/* Confirm — commits the staged selection and closes the dropdown */}
          <div className="shrink-0 border-t bg-white p-2">
            <button
              type="button"
              onClick={commitAndClose}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-purple-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-purple-700"
            >
              <Check className="h-3.5 w-3.5" />
              Add Selected{draft.length > 0 ? ` (${draft.length})` : ""}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StaffFormDialog({
  open,
  onClose,
  staff,
}: {
  open: boolean;
  onClose: () => void;
  staff?: Staff;
}) {
  const pushToast = useToastStore((s) => s.push);
  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();
  const [name, setName] = useState("");
  const [assignedServices, setAssignedServices] = useState<string[]>([]);

  // This dialog never unmounts — the parent just toggles `open` — so its
  // form state must be reset explicitly every time it opens, or editing one
  // staff member right after another (or after adding one) would keep
  // showing the previous member's name/roles instead of the right ones.
  useEffect(() => {
    if (!open) return;
    setName(staff?.name ?? "");
    // Roles were joined with ", " when saved (see submit() below) — split
    // them back out for the multi-select's staged selection.
    setAssignedServices(staff?.title ? staff.title.split(", ").filter(Boolean) : []);
  }, [open, staff]);

  const saving = createStaff.isPending || updateStaff.isPending;

  function submit() {
    if (!name.trim()) {
      pushToast({ variant: "error", title: "Name required", description: "Please enter the staff member's full name." });
      return;
    }
    if (assignedServices.length === 0) {
      pushToast({ variant: "error", title: "Role required", description: "Please assign at least one service or role." });
      return;
    }
    const payload = { name: name.trim(), title: assignedServices.join(", "), assignedServices };
    const onSuccess = () => {
      pushToast({
        variant: "success",
        title: staff ? "Staff updated" : "Staff added",
        description: staff ? `${name}'s details have been updated.` : `${name} has been added to your roster.`,
      });
      onClose();
    };
    const onError = () => {
      pushToast({
        variant: "error",
        title: staff ? "Failed to update staff" : "Failed to add staff",
        description: "Something went wrong. Please try again.",
      });
    };

    if (staff) {
      updateStaff.mutate({ id: staff.id, data: payload }, { onSuccess, onError });
    } else {
      createStaff.mutate(payload, { onSuccess, onError });
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{staff ? "Edit Staff Member" : "Add New Staff Member"}</DialogTitle>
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
            <Button variant="magenta" className="flex-1" onClick={submit} disabled={saving}>
              {saving ? "Saving…" : staff ? "Save Changes" : "Add Staff"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function StaffPage() {
  const [addOpen, setAddOpen] = useState(false);
  const [editStaff, setEditStaff] = useState<Staff | undefined>();
  const deleteStaff = useDeleteStaff();
  const pushToast = useToastStore((s) => s.push);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const { data: staff } = useStaffList();
  const { data: schedule } = useStaffSchedule(today);
  const list: Staff[] = (staff as Staff[] | undefined) ?? [];
  const scheduleList: StaffSchedule[] = (schedule as StaffSchedule[] | undefined) ?? [];

  function handleDelete(s: Staff) {
    deleteStaff.mutate(s.id, {
      onSuccess: () => pushToast({ variant: "success", title: "Staff removed", description: `${s.name} has been removed from your roster.` }),
      onError: () => pushToast({ variant: "error", title: "Failed to remove staff", description: "Something went wrong. Please try again." }),
    });
  }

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
        <Button variant="default" className="gap-2" onClick={() => { setEditStaff(undefined); setAddOpen(true); }}>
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
            ? "Your floor is busy. Consider staggering breaks outside peak hours to keep capacity high."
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
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="h-12 w-12 shrink-0 rounded-full bg-brand-purple-100 flex items-center justify-center text-sm font-bold text-brand-purple-700">
                        {getInitials(s.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-900">{s.name}</p>
                        {/* s.title is the assigned services/roles, joined with ", " when
                            saved — `truncate` used to cut it to one line after the first
                            couple, hiding the rest of what this member is assigned to. */}
                        <p className="text-xs text-gray-500">{s.title.split(",").map((r) => r.trim()).filter(Boolean).join(" · ")}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => { setEditStaff(s); setAddOpen(true); }}
                        aria-label={`Edit ${s.name}`}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-brand-purple-50 hover:text-brand-purple-600 transition-colors"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(s)}
                        disabled={deleteStaff.isPending}
                        aria-label={`Remove ${s.name}`}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors disabled:opacity-60"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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

      <StaffFormDialog
        open={addOpen}
        onClose={() => { setAddOpen(false); setEditStaff(undefined); }}
        staff={editStaff}
      />
    </div>
  );
}
