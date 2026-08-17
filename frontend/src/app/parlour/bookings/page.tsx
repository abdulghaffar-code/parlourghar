"use client";
import { useMemo, useState } from "react";
import {
  Search, Plus, CalendarPlus, Check, X, Phone, Scissors, Clock, Inbox,
  Gem, ListFilter, CheckCircle2, XCircle, Users,
} from "lucide-react";
import { useMerchantBookings, useUpdateBookingStatus } from "@/hooks/useMerchantBookings";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNow } from "@/hooks/useNow";
import { servicesApi, merchantBookingsApi } from "@/lib/api-client";
import { cn, formatTime, formatDate, formatPrice, getInitials, parseBookingNotes, whatsAppLink, formatDuration } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { BookingCalendar, toDateKey } from "@/components/parlour/bookings/BookingCalendar";
import { useToastStore } from "@/store/toastStore";
import type { BookingStatus } from "@/types";
import type { Booking } from "@/types/parlour";
import type { ParlourService } from "@/types/parlour";

// ─── Status tabs ─────────────────────────────────────────────────────────────
// Accepted / Rejected / Pending are split into separate tabs so confirming or
// rejecting a request moves it to its own section instead of reshuffling the
// grid in front of you.
type TabKey = "ALL" | "ACCEPTED" | "PENDING" | "REJECTED";

const TABS: { key: TabKey; label: string; icon: typeof ListFilter; statuses: BookingStatus[] }[] = [
  { key: "ALL", label: "All", icon: ListFilter, statuses: [] },
  { key: "ACCEPTED", label: "Accepted", icon: CheckCircle2, statuses: ["CONFIRMED"] },
  { key: "PENDING", label: "Pending", icon: Clock, statuses: ["PENDING", "AWAITING_SLOT"] },
  { key: "REJECTED", label: "Rejected", icon: XCircle, statuses: ["CANCELLED"] },
];

const STATUS_BADGE: Record<string, "confirmed" | "pending" | "completed" | "cancelled" | "magenta"> = {
  CONFIRMED: "confirmed",
  PENDING: "pending",
  AWAITING_SLOT: "magenta",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

const STATUS_LABEL: Record<string, string> = {
  CONFIRMED: "Accepted",
  PENDING: "Pending",
  AWAITING_SLOT: "Next Slot",
  COMPLETED: "Completed",
  CANCELLED: "Rejected",
};

const STATUS_DOT: Record<string, string> = {
  CONFIRMED: "bg-green-500",
  PENDING: "bg-amber-500",
  AWAITING_SLOT: "bg-brand-purple-500",
  COMPLETED: "bg-pink-400",
  CANCELLED: "bg-red-400",
};

function BookingCard({
  booking,
  onStatusChange,
  busy,
}: {
  booking: Booking;
  onStatusChange: (id: string, s: BookingStatus) => void;
  busy: boolean;
}) {
  const isPending = booking.status === "PENDING" || booking.status === "AWAITING_SLOT";
  const isConfirmed = booking.status === "CONFIRMED";
  // Live "how long has this client been waiting" — ticks every second.
  const now = useNow();
  const waitingMs = Math.max(0, now - new Date(booking.createdAt).getTime());
  // The client wizard packs occasion details into the notes string
  // ("Event: Nikkah · Bridal Makeover: Yes") — surface them as chips.
  const parsed = parseBookingNotes(booking.notes);
  const hasOccasion = Boolean(parsed.eventType || parsed.isBridal !== undefined || parsed.extra);

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      {/* Status accent bar */}
      <span className={cn("absolute inset-x-0 top-0 h-1", STATUS_DOT[booking.status] ?? "bg-gray-300")} />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-purple-100 text-sm font-semibold text-brand-purple-700">
            {getInitials(booking.clientName ?? "Guest")}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-gray-900">
              {booking.clientName ?? "Guest client"}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-400">
              <Clock className="h-3 w-3" />
              {formatDate(booking.slotTime)} · {formatTime(booking.slotTime)}
            </p>
            {isPending && (
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-amber-600">
                <Clock className="h-3 w-3" />
                Waiting {formatDuration(waitingMs)}
              </p>
            )}
          </div>
        </div>
        <Badge variant={STATUS_BADGE[booking.status] ?? "default"} className="shrink-0">
          {STATUS_LABEL[booking.status] ?? booking.status.replace("_", " ")}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-gray-50/80 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Service{(booking.serviceNames?.length ?? 0) > 1 ? "s" : ""}
          </p>
          {booking.serviceNames?.length ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {booking.serviceNames.map((name, i) => (
                <span
                  key={`${name}-${i}`}
                  className="inline-block rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-gray-700 ring-1 ring-gray-200"
                >
                  {name}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-0.5 font-medium text-gray-800">—</p>
          )}
        </div>
        <div className="rounded-xl bg-gray-50/80 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Artist</p>
          <p className="mt-0.5 flex items-center gap-1 truncate font-medium text-gray-800">
            <Scissors className="h-3.5 w-3.5 shrink-0 text-brand-purple-500" />
            {booking.stylistName || "Not assigned"}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="flex items-center gap-1.5 text-xs text-gray-400">
          <Phone className="h-3 w-3" /> {booking.clientPhone || "No phone"}
          {booking.clientPhone && (
            <a
              href={whatsAppLink(booking.clientPhone)}
              target="_blank"
              rel="noopener noreferrer"
              title="Message on WhatsApp"
              aria-label={`Message ${booking.clientName ?? "client"} on WhatsApp`}
              onClick={(e) => e.stopPropagation()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-500 text-white shadow-sm transition-transform hover:scale-110 hover:bg-green-600"
            >
              <WhatsAppIcon className="h-5 w-5" />
            </a>
          )}
        </span>
        <span className="font-semibold text-brand-magenta-500">{formatPrice(booking.total)}</span>
      </div>

      {hasOccasion && (
        <div className="mt-4 rounded-xl bg-gradient-to-r from-[#FBF1F3] to-[#F6D6DB]/40 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-purple-600/80">
            Occasion Details
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {parsed.eventType && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-purple-700 ring-1 ring-brand-purple-100">
                {parsed.eventType}
              </span>
            )}
            {parsed.isBridal !== undefined && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1",
                  parsed.isBridal
                    ? "bg-rose-50 text-rose-600 ring-rose-200"
                    : "bg-gray-50 text-gray-500 ring-gray-200"
                )}
              >
                <Gem
                  className={cn(
                    "h-3.5 w-3.5",
                    parsed.isBridal ? "text-rose-500" : "text-gray-400"
                  )}
                />
                {parsed.isBridal ? "Bridal Makeover" : "Regular Visit"}
              </span>
            )}
            {parsed.extra && (
              <span className="text-xs italic text-gray-500">“{parsed.extra}”</span>
            )}
          </div>
        </div>
      )}

      {(isPending || isConfirmed) && (
        <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
          {isPending && (
            <>
              <Button
                variant="default"
                size="sm"
                className="flex-1 gap-1.5 bg-green-600 hover:bg-green-700"
                disabled={busy}
                onClick={() => onStatusChange(booking.id, "CONFIRMED")}
              >
                <Check className="h-3.5 w-3.5" /> Accept
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 gap-1.5 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                disabled={busy}
                onClick={() => onStatusChange(booking.id, "CANCELLED")}
              >
                <X className="h-3.5 w-3.5" /> Reject
              </Button>
            </>
          )}
          {isConfirmed && (
            <Button
              variant="default"
              size="sm"
              className="flex-1 bg-green-600 hover:bg-green-700"
              disabled={busy}
              onClick={() => onStatusChange(booking.id, "COMPLETED")}
            >
              Mark as Arrived
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// A single wizard submission covering multiple people creates one Booking row
// per person (each can be accepted/rejected independently), sharing a
// groupId — rendered here as one container with a sub-card per person
// instead of scattering them across separate cards on the board.
function GroupedBookingCard({
  group,
  onStatusChange,
  busy,
}: {
  group: Booking[];
  onStatusChange: (id: string, s: BookingStatus) => void;
  busy: boolean;
}) {
  const first = group[0];
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-brand-purple-200/70 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md md:col-span-2">
      <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-purple-500 to-brand-magenta-400" />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-purple-100 text-sm font-semibold text-brand-purple-700">
            {getInitials(first.clientName ?? "Guest")}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-gray-900">
              {first.clientName ?? "Guest client"}
            </h3>
            <span className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-400">
              <Phone className="h-3 w-3" /> {first.clientPhone || "No phone"}
              {first.clientPhone && (
                <a
                  href={whatsAppLink(first.clientPhone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Message on WhatsApp"
                  aria-label={`Message ${first.clientName ?? "client"} on WhatsApp`}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-500 text-white shadow-sm transition-transform hover:scale-110 hover:bg-green-600"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                </a>
              )}
            </span>
          </div>
        </div>
        <Badge variant="magenta" className="shrink-0 gap-1">
          <Users className="h-3 w-3" /> Party of {group.length}
        </Badge>
      </div>

      <div className="mt-4 space-y-3">
        {group.map((b, i) => {
          const isPending = b.status === "PENDING" || b.status === "AWAITING_SLOT";
          const isConfirmed = b.status === "CONFIRMED";
          return (
            <div key={b.id} className="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-bold text-gray-800">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-purple-600 text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  Person {i + 1}
                </p>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <Clock className="h-3 w-3" />
                    {formatDate(b.slotTime)} · {formatTime(b.slotTime)}
                  </span>
                  <Badge variant={STATUS_BADGE[b.status] ?? "default"}>
                    {STATUS_LABEL[b.status] ?? b.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>

              {b.serviceNames?.length ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {b.serviceNames.map((name, j) => (
                    <span
                      key={`${name}-${j}`}
                      className="inline-block rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-gray-700 ring-1 ring-gray-200"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="flex items-center gap-1 text-xs text-gray-500">
                  <Scissors className="h-3 w-3 text-brand-purple-500" />
                  {b.stylistName || "Not assigned"}
                </span>
                <span className="text-xs font-semibold text-brand-magenta-500">{formatPrice(b.total)}</span>
              </div>

              {(isPending || isConfirmed) && (
                <div className="mt-3 flex gap-2 border-t border-gray-200 pt-2.5">
                  {isPending && (
                    <>
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1 gap-1.5 bg-green-600 hover:bg-green-700"
                        disabled={busy}
                        onClick={() => onStatusChange(b.id, "CONFIRMED")}
                      >
                        <Check className="h-3.5 w-3.5" /> Accept
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 gap-1.5 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                        disabled={busy}
                        onClick={() => onStatusChange(b.id, "CANCELLED")}
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                    </>
                  )}
                  {isConfirmed && (
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1 bg-green-600 hover:bg-green-700"
                      disabled={busy}
                      onClick={() => onStatusChange(b.id, "COMPLETED")}
                    >
                      Mark as Arrived
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Add Custom Booking — helpers ────────────────────────────────────────────

/** "14:30" → "2:30 PM" */
function formatSlotLabel(value: string): string {
  const [hStr, m] = value.split(":");
  const h = Number(hStr);
  const period = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${period}`;
}

/** Half-hour slots between two "HH:mm" times, e.g. "10:00" → "20:00". */
function generateTimeSlots(openTime: string, closeTime: string, stepMins = 30): string[] {
  const toMins = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
  };
  const start = toMins(openTime);
  const end = toMins(closeTime);
  const slots: string[] = [];
  for (let t = start; t < end; t += stepMins) {
    slots.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return slots;
}

/** A "HH:mm" slot on the given date has already gone by. */
function isPastSlot(dateStr: string, time: string): boolean {
  if (!dateStr) return false;
  const [h, m] = time.split(":").map(Number);
  const d = new Date(`${dateStr}T00:00:00`);
  d.setHours(h, m, 0, 0);
  return d <= new Date();
}

/** date "YYYY-MM-DD" + time "HH:mm" → ISO string, in the browser's local time. */
function toIsoSlot(dateStr: string, time: string): string {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(`${dateStr}T00:00:00`);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

interface BookingAvailability {
  openTime: string;
  closeTime: string;
  isOffDay: boolean;
  bookedSlots: string[];
}

interface CustomPerson {
  serviceMode: "catalog" | "custom";
  serviceId: string;
  customServiceName: string;
  customServicePrice: number;
  timeSlot: string;
  discount: number;
}

function emptyCustomPerson(): CustomPerson {
  return {
    serviceMode: "catalog",
    serviceId: "",
    customServiceName: "",
    customServicePrice: 0,
    timeSlot: "",
    discount: 0,
  };
}

function emptyCustomBookingForm() {
  return {
    clientName: "",
    clientPhone: "",
    // Left blank on purpose — the time-slot picker below stays disabled
    // until the owner actively picks a date, instead of silently defaulting
    // to today.
    date: "",
    persons: [emptyCustomPerson()],
    paymentStatus: "CASH_PENDING",
    notes: "",
  };
}

/** Base amount, clamped discount, and payable total for one person's service selection. */
function personAmount(person: CustomPerson, services?: ParlourService[]) {
  const selected = services?.find((s) => s.id === person.serviceId);
  const base = person.serviceMode === "custom" ? person.customServicePrice || 0 : selected?.price ?? 0;
  const discount = Math.min(Math.max(person.discount || 0, 0), base);
  return { base, discount, total: Math.max(0, base - discount) };
}

/** Modal for manually entering walk-in / offline bookings. */
function AddCustomBookingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [form, setForm] = useState(emptyCustomBookingForm);

  // Fetch services for the "from menu" picker
  const { data: services } = useQuery<ParlourService[]>({
    queryKey: ["services"],
    queryFn: () => servicesApi.list().then((r) => r.data),
    enabled: open,
  });

  // Working hours + already-booked slot times for the chosen date — enabled
  // only once a date is actually picked (see emptyCustomBookingForm), so the
  // time-slot pickers below have nothing to show until then.
  const { data: availability, isFetching: loadingSlots } = useQuery<BookingAvailability>({
    queryKey: ["booking-availability", form.date],
    queryFn: () => merchantBookingsApi.availability(form.date).then((r) => r.data),
    enabled: open && !!form.date,
  });

  const slots = useMemo(
    () => (availability && !availability.isOffDay ? generateTimeSlots(availability.openTime, availability.closeTime) : []),
    [availability]
  );

  const grandTotal = form.persons.reduce((sum, p) => sum + personAmount(p, services).total, 0);

  function resetForm() {
    setForm(emptyCustomBookingForm());
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function updatePerson(index: number, patch: Partial<CustomPerson>) {
    setForm((f) => ({ ...f, persons: f.persons.map((p, i) => (i === index ? { ...p, ...patch } : p)) }));
  }

  function addPerson() {
    setForm((f) => ({ ...f, persons: [...f.persons, emptyCustomPerson()] }));
  }

  function removePerson(index: number) {
    setForm((f) => ({ ...f, persons: f.persons.filter((_, i) => i !== index) }));
  }

  const createBooking = useMutation({
    mutationFn: async () => {
      // Every person from this one walk-in party shares a groupId (only when
      // there's more than one) so the board renders them as one "party of N"
      // card, matching the client-facing booking wizard.
      const groupId = form.persons.length > 1 ? crypto.randomUUID() : undefined;
      for (const p of form.persons) {
        const { discount } = personAmount(p, services);
        await merchantBookingsApi.create({
          clientName: form.clientName.trim(),
          clientPhone: form.clientPhone.trim() || undefined,
          serviceIds: p.serviceMode === "catalog" && p.serviceId ? [p.serviceId] : [],
          customServiceName: p.serviceMode === "custom" ? p.customServiceName.trim() : undefined,
          customServicePrice: p.serviceMode === "custom" ? p.customServicePrice : undefined,
          slotTime: toIsoSlot(form.date, p.timeSlot),
          discount,
          paymentStatus: form.paymentStatus,
          notes: form.notes.trim() || undefined,
          groupId,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["merchant-bookings"] });
      qc.invalidateQueries({ queryKey: ["booking-availability"] });
      pushToast({
        variant: "success",
        title: form.persons.length > 1 ? "Bookings added" : "Booking added",
        description:
          form.persons.length > 1
            ? `${form.persons.length} bookings have been recorded.`
            : "Custom booking has been recorded.",
      });
      handleClose();
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Couldn't add the booking. Please try again.";
      pushToast({ variant: "error", title: "Failed", description: String(message) });
    },
  });

  function handleSubmit() {
    if (!form.clientName.trim()) {
      pushToast({ variant: "error", title: "Name required", description: "Please enter the customer name." });
      return;
    }
    if (!form.date) {
      pushToast({ variant: "error", title: "Date required", description: "Please pick a date first." });
      return;
    }
    for (let i = 0; i < form.persons.length; i++) {
      const p = form.persons[i];
      const who = form.persons.length > 1 ? `Person ${i + 1}: ` : "";
      if (p.serviceMode === "catalog" && !p.serviceId) {
        pushToast({ variant: "error", title: "Service required", description: `${who}Please select a service.` });
        return;
      }
      if (p.serviceMode === "custom" && (!p.customServiceName.trim() || !p.customServicePrice || p.customServicePrice <= 0)) {
        pushToast({ variant: "error", title: "Custom service required", description: `${who}Enter a name and price for the custom service.` });
        return;
      }
      if (!p.timeSlot) {
        pushToast({ variant: "error", title: "Time slot required", description: `${who}Pick an available time slot.` });
        return;
      }
    }
    createBooking.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5 text-brand-purple-600" />
            Add Custom Booking
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-500 -mt-2 mb-2">Record a walk-in or offline booking manually.</p>

        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Customer Name <span className="text-red-500">*</span></Label>
              <Input
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                placeholder="e.g. Sana Ahmed"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Phone Number</Label>
              <Input
                value={form.clientPhone}
                onChange={(e) => setForm({ ...form, clientPhone: e.target.value })}
                placeholder="03xx-xxxxxxx"
                inputMode="tel"
                className="mt-1"
              />
            </div>
          </div>

          {/* Date — shared by everyone in this party; nothing below unlocks
              until this is actually picked (no more silently defaulting to
              today). */}
          <div>
            <Label>Date <span className="text-red-500">*</span></Label>
            <div className="mt-1">
              <DatePicker
                value={form.date}
                onChange={(v) =>
                  setForm((f) => ({ ...f, date: v, persons: f.persons.map((p) => ({ ...p, timeSlot: "" })) }))
                }
                min={new Date().toISOString().slice(0, 10)}
                placeholder="Tap to select a date…"
              />
            </div>
          </div>

          {/* One block per person — service, amount, and their own time slot.
              Add more when this walk-in party covers several people. */}
          <div className="space-y-4">
            {form.persons.map((person, index) => {
              const { base, total } = personAmount(person, services);
              const usedByOthers = form.persons
                .filter((_, i) => i !== index)
                .map((p) => p.timeSlot)
                .filter(Boolean);
              return (
                <div key={index} className="rounded-2xl border border-gray-200 p-4">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-2 text-sm font-bold text-gray-800">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-purple-600 text-[10px] font-bold text-white">
                        {index + 1}
                      </span>
                      {form.persons.length > 1 ? `Person ${index + 1}` : "Service Details"}
                    </p>
                    {form.persons.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePerson(index)}
                        className="text-xs font-semibold text-red-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {/* Service — from the salon's menu, or a one-off custom service */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between">
                      <Label>Service <span className="text-red-500">*</span></Label>
                      <div className="flex gap-1 rounded-lg bg-gray-100 p-0.5">
                        {(["catalog", "custom"] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => updatePerson(index, { serviceMode: mode })}
                            className={cn(
                              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                              person.serviceMode === mode ? "bg-white text-brand-purple-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
                            )}
                          >
                            {mode === "catalog" ? "From Menu" : "Custom Service"}
                          </button>
                        ))}
                      </div>
                    </div>

                    {person.serviceMode === "catalog" ? (
                      <Select value={person.serviceId} onValueChange={(v) => updatePerson(index, { serviceId: v })}>
                        <SelectTrigger className="mt-1.5">
                          <SelectValue placeholder="Select a service…" />
                        </SelectTrigger>
                        <SelectContent>
                          {(services ?? []).map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name} — {formatPrice(s.price)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Input
                          value={person.customServiceName}
                          onChange={(e) => updatePerson(index, { customServiceName: e.target.value })}
                          placeholder="e.g. Party Hairstyling"
                        />
                        <Input
                          type="number"
                          min={0}
                          value={person.customServicePrice || ""}
                          onChange={(e) => updatePerson(index, { customServicePrice: +e.target.value })}
                          placeholder="Price (PKR)"
                        />
                      </div>
                    )}
                  </div>

                  {/* Amount — auto-filled from the selected/custom service, with an optional discount */}
                  <div className="mt-3 rounded-xl border border-brand-purple-100 bg-brand-purple-50/40 p-3.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Amount</span>
                      <span className="font-semibold text-gray-900">{formatPrice(base)}</span>
                    </div>
                    <div className="mt-2.5">
                      <Label className="text-xs text-gray-500">Discount (PKR) <span className="font-normal text-gray-400">— optional</span></Label>
                      <Input
                        type="number"
                        min={0}
                        max={base || undefined}
                        value={person.discount || ""}
                        onChange={(e) => updatePerson(index, { discount: +e.target.value })}
                        placeholder="0"
                        className="mt-1"
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-brand-purple-100 pt-2">
                      <span className="text-sm font-bold text-gray-700">Payable</span>
                      <span className="text-base font-bold text-brand-magenta-600">{formatPrice(total)}</span>
                    </div>
                  </div>

                  {/* Time slot grid — disabled until a date is picked above;
                      already-booked, past, and already-used-by-another-person
                      slots are struck through and can't be selected. */}
                  <div className="mt-3">
                    <Label className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-brand-purple-500" />
                      Time Slot <span className="text-red-500">*</span>
                    </Label>
                    {!form.date ? (
                      <p className="mt-2 rounded-xl bg-gray-50 px-4 py-3 text-xs font-medium text-gray-400">
                        Pick a date above to see available times.
                      </p>
                    ) : loadingSlots ? (
                      <div className="mt-2 flex h-14 items-center justify-center rounded-xl bg-brand-purple-50/60 text-xs text-gray-400">
                        Loading available times…
                      </div>
                    ) : availability?.isOffDay ? (
                      <p className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-xs font-medium text-amber-700">
                        The salon is marked closed on this day — pick another date.
                      </p>
                    ) : (
                      <>
                        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                          {slots.map((slot) => {
                            const booked = availability?.bookedSlots.includes(slot) || usedByOthers.includes(slot);
                            const past = isPastSlot(form.date, slot);
                            const disabled = booked || past;
                            const active = person.timeSlot === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={disabled}
                                title={booked ? "Already booked" : past ? "This time has passed" : undefined}
                                onClick={() => updatePerson(index, { timeSlot: slot })}
                                className={cn(
                                  "rounded-lg border px-2 py-2 text-xs font-semibold transition-all",
                                  disabled
                                    ? "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300 line-through"
                                    : active
                                      ? "border-brand-purple-600 bg-brand-purple-600 text-white shadow-sm"
                                      : "border-gray-200 bg-white text-gray-700 hover:border-brand-purple-300 hover:bg-brand-purple-50"
                                )}
                              >
                                {formatSlotLabel(slot)}
                              </button>
                            );
                          })}
                        </div>
                        {slots.length > 0 &&
                          slots.every(
                            (s) => availability?.bookedSlots.includes(s) || usedByOthers.includes(s) || isPastSlot(form.date, s)
                          ) && (
                            <p className="mt-2 text-xs font-medium text-brand-magenta-600">
                              No slots left on this date. Please pick another date.
                            </p>
                          )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={addPerson}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-purple-300 py-2.5 text-sm font-semibold text-brand-purple-600 hover:bg-brand-purple-50"
            >
              <Plus className="h-4 w-4" /> Add Another Person
            </button>

            {form.persons.length > 1 && (
              <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
                <span className="text-sm font-bold text-gray-700">Grand Total ({form.persons.length} people)</span>
                <span className="text-base font-extrabold text-brand-magenta-600">{formatPrice(grandTotal)}</span>
              </div>
            )}
          </div>

          <div>
            <Label>Payment Status</Label>
            <Select value={form.paymentStatus} onValueChange={(v) => setForm({ ...form, paymentStatus: v })}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH_PENDING">Cash (Pending)</SelectItem>
                <SelectItem value="CASH_PAID">Cash (Paid)</SelectItem>
                <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                <SelectItem value="EASYPAISA">Easypaisa</SelectItem>
                <SelectItem value="JAZZCASH">JazzCash</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Notes (optional)</Label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              placeholder="Any special instructions or notes…"
              className="mt-1 w-full resize-none rounded-xl border px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="secondary" className="flex-1" onClick={handleClose}>Cancel</Button>
            <Button variant="magenta" className="flex-1" onClick={handleSubmit} disabled={createBooking.isPending}>
              {createBooking.isPending ? "Saving…" : "Add Booking"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("ALL");
  const [search, setSearch] = useState("");
  const [customBookingOpen, setCustomBookingOpen] = useState(false);
  // "YYYY-MM-DD", or null when no calendar date is selected — set by tapping
  // a date in BookingCalendar below.
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  // isLoading (not isFetching) — true only for the very first load with no
  // cached data yet, so the background 20s poll never flashes this loader
  // over cards that are already on screen.
  const { data: bookings, isLoading } = useMerchantBookings();
  const updateStatus = useUpdateBookingStatus();
  const list = (bookings as Booking[] | undefined) ?? [];

  const counts = useMemo(() => {
    const base: Record<TabKey, number> = { ALL: list.length, ACCEPTED: 0, PENDING: 0, REJECTED: 0 };
    for (const b of list) {
      if (b.status === "CONFIRMED") base.ACCEPTED += 1;
      else if (b.status === "PENDING" || b.status === "AWAITING_SLOT") base.PENDING += 1;
      else if (b.status === "CANCELLED") base.REJECTED += 1;
    }
    return base;
  }, [list]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tab = TABS.find((t) => t.key === activeTab)!;
    return list
      .filter((b) => !tab.statuses.length || tab.statuses.includes(b.status))
      .filter((b) => !selectedDate || (b.slotTime && toDateKey(new Date(b.slotTime)) === selectedDate))
      .filter(
        (b) =>
          !q ||
          (b.clientName ?? "").toLowerCase().includes(q) ||
          (b.bookingRef ?? "").toLowerCase().includes(q)
      );
  }, [list, activeTab, search, selectedDate]);

  // Bookings from the same multi-person wizard submission share a groupId —
  // cluster them into one array so they render as a single "party" container
  // instead of separate cards scattered across the board.
  const groups = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of filtered) {
      const key = b.groupId || b.id;
      const arr = map.get(key);
      if (arr) arr.push(b);
      else map.set(key, [b]);
    }
    return Array.from(map.values());
  }, [filtered]);

  const pushSuccess = (title: string, description: string) =>
    useToastStore.getState().push({ variant: "success", title, description });

  function handleStatusChange(id: string, status: BookingStatus) {
    updateStatus.mutate(
      { id, status },
      {
        onSuccess: () => {
          if (status === "CONFIRMED") {
            pushSuccess("Appointment accepted", "The client has been notified and the slot is locked in.");
          } else if (status === "CANCELLED") {
            pushSuccess("Appointment rejected", "The booking was moved to your Rejected list.");
          } else if (status === "COMPLETED") {
            pushSuccess("Marked as arrived", "The appointment is now marked as completed.");
          }
        },
      }
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-brand-purple-700">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100">
              <CalendarPlus className="h-5 w-5 text-brand-purple-600" />
            </span>
            Appointment Reservations
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage, accept, or reject client booking requests.
          </p>
        </div>
        <Button variant="magenta" onClick={() => setCustomBookingOpen(true)} className="gap-2 self-start">
          <Plus className="h-4 w-4" /> Add Custom Booking
        </Button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        {/* Calendar sidebar — sticks in place while the board scrolls, so it
            stays reachable without having to scroll back up on a long list. */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <BookingCalendar bookings={list} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
        </div>

        <div className="min-w-0">
          {/* Status tabs — accepted / pending / rejected bookings stay in their own section */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-brand-purple-100 bg-brand-purple-50/50 p-1.5">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={cn(
                    "group flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200",
                    active
                      ? "bg-white text-brand-purple-700 shadow-sm ring-1 ring-brand-purple-100"
                      : "text-gray-500 hover:bg-white/70 hover:text-brand-purple-600"
                  )}
                >
                  <Icon className={cn("h-4 w-4", active ? "text-brand-purple-600" : "text-gray-400 group-hover:text-brand-purple-500")} />
                  {label}
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold transition-colors",
                      active ? "bg-brand-purple-100 text-brand-purple-700" : "bg-gray-100 text-gray-500"
                    )}
                  >
                    {counts[key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 mb-5 flex w-full flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 transition-colors focus-within:border-brand-purple-300 focus-within:ring-2 focus-within:ring-brand-purple-100">
              <Search className="h-4 w-4 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by client name or booking ID..."
                className="w-full flex-1 bg-transparent text-sm focus:outline-none"
              />
            </div>
            {filtered.length > 0 && (
              <span className="hidden text-xs font-medium text-gray-400 sm:block">
                Showing {filtered.length} of {list.length} bookings
              </span>
            )}
          </div>

          {selectedDate && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-brand-purple-50 px-4 py-2.5">
              <span className="text-sm font-semibold text-brand-purple-700">
                Showing bookings for {formatDate(selectedDate)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="shrink-0 text-xs font-semibold text-brand-purple-600 hover:underline"
              >
                Show all dates
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-purple-500 border-t-transparent" />
              <p className="text-sm font-medium text-gray-500">Loading bookings…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
              <Inbox className="h-8 w-8 text-gray-300" />
              <p className="font-semibold text-gray-600">No bookings in this section</p>
              <p className="text-sm text-gray-400">
                {selectedDate
                  ? "No bookings on this date. Try another date or clear the filter."
                  : activeTab === "PENDING"
                    ? "New appointment requests will appear here for you to accept or reject."
                    : "Try a different tab or search term."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {groups.map((g) =>
                g.length > 1 ? (
                  <GroupedBookingCard
                    key={g[0].groupId}
                    group={g}
                    busy={updateStatus.isPending}
                    onStatusChange={handleStatusChange}
                  />
                ) : (
                  <BookingCard
                    key={g[0].id}
                    booking={g[0]}
                    busy={updateStatus.isPending}
                    onStatusChange={handleStatusChange}
                  />
                )
              )}
            </div>
          )}
        </div>
      </div>

      <AddCustomBookingModal open={customBookingOpen} onClose={() => setCustomBookingOpen(false)} />
    </div>
  );
}
