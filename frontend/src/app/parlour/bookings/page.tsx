"use client";
import { useMemo, useState } from "react";
import {
  Search, Plus, CalendarPlus, Check, X, Phone, Scissors, Clock, Inbox,
  Gem, ListFilter, CheckCircle2, XCircle,
} from "lucide-react";
import { useMerchantBookings, useUpdateBookingStatus } from "@/hooks/useMerchantBookings";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { servicesApi, merchantBookingsApi } from "@/lib/api-client";
import { cn, formatTime, formatDate, formatPrice, getInitials, parseBookingNotes, whatsAppLink } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

/** Brand WhatsApp glyph — lucide has no official mark, so this is inlined. */
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.87.5 3.62 1.44 5.13L2 22l5.09-1.53a9.9 9.9 0 0 0 4.95 1.33h.005c5.46 0 9.9-4.45 9.9-9.91C21.955 6.44 17.5 2 12.04 2zm5.8 15.7a8.2 8.2 0 0 1-5.8 2.4h-.004a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.02.9.91-2.94-.2-.31a8.17 8.17 0 0 1-1.26-4.4c0-4.53 3.7-8.22 8.26-8.22 2.21 0 4.28.86 5.84 2.42a8.15 8.15 0 0 1 2.42 5.81c0 4.53-3.7 8.22-8.24 8.22z" />
    </svg>
  );
}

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
          </div>
        </div>
        <Badge variant={STATUS_BADGE[booking.status] ?? "default"} className="shrink-0">
          {STATUS_LABEL[booking.status] ?? booking.status.replace("_", " ")}
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-gray-50/80 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Service</p>
          <p className="mt-0.5 truncate font-medium text-gray-800">
            {booking.serviceNames?.join(", ") || ""}
          </p>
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
              className="flex h-5 w-5 items-center justify-center rounded-full text-green-600 transition-colors hover:bg-green-50"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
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

function emptyCustomBookingForm() {
  return {
    clientName: "",
    clientPhone: "",
    serviceMode: "catalog" as "catalog" | "custom",
    serviceId: "",
    customServiceName: "",
    customServicePrice: 0,
    date: new Date().toISOString().slice(0, 10),
    timeSlot: "",
    paymentStatus: "CASH_PENDING",
    discount: 0,
    notes: "",
  };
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

  // Working hours + already-booked slot times for the chosen date — fetched
  // the moment a date exists (today, by default) so timings show right away
  // instead of waiting for a separate action.
  const { data: availability, isFetching: loadingSlots } = useQuery<BookingAvailability>({
    queryKey: ["booking-availability", form.date],
    queryFn: () => merchantBookingsApi.availability(form.date).then((r) => r.data),
    enabled: open && !!form.date,
  });

  const slots = useMemo(
    () => (availability && !availability.isOffDay ? generateTimeSlots(availability.openTime, availability.closeTime) : []),
    [availability]
  );

  const selectedService = services?.find((s) => s.id === form.serviceId);
  const baseAmount = form.serviceMode === "custom" ? form.customServicePrice || 0 : selectedService?.price ?? 0;
  const discount = Math.min(Math.max(form.discount || 0, 0), baseAmount);
  const totalAmount = Math.max(0, baseAmount - discount);

  function resetForm() {
    setForm(emptyCustomBookingForm());
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  const createBooking = useMutation({
    mutationFn: () =>
      merchantBookingsApi
        .create({
          clientName: form.clientName.trim(),
          clientPhone: form.clientPhone.trim() || undefined,
          serviceIds: form.serviceMode === "catalog" && form.serviceId ? [form.serviceId] : [],
          customServiceName: form.serviceMode === "custom" ? form.customServiceName.trim() : undefined,
          customServicePrice: form.serviceMode === "custom" ? form.customServicePrice : undefined,
          slotTime: toIsoSlot(form.date, form.timeSlot),
          discount,
          paymentStatus: form.paymentStatus,
          notes: form.notes.trim() || undefined,
        })
        .then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["merchant-bookings"] });
      qc.invalidateQueries({ queryKey: ["booking-availability"] });
      pushToast({ variant: "success", title: "Booking added", description: "Custom booking has been recorded." });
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
    if (form.serviceMode === "catalog" && !form.serviceId) {
      pushToast({ variant: "error", title: "Service required", description: "Please select a service." });
      return;
    }
    if (form.serviceMode === "custom" && (!form.customServiceName.trim() || !form.customServicePrice || form.customServicePrice <= 0)) {
      pushToast({ variant: "error", title: "Custom service required", description: "Enter a name and price for the custom service." });
      return;
    }
    if (!form.date || !form.timeSlot) {
      pushToast({ variant: "error", title: "Time slot required", description: "Pick a date and an available time slot." });
      return;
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
          <div className="grid grid-cols-2 gap-4">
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

          {/* Service — from the salon's menu, or a one-off custom service */}
          <div>
            <div className="flex items-center justify-between">
              <Label>Service <span className="text-red-500">*</span></Label>
              <div className="flex gap-1 rounded-lg bg-gray-100 p-0.5">
                {(["catalog", "custom"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, serviceMode: mode }))}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                      form.serviceMode === mode ? "bg-white text-brand-purple-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
                    )}
                  >
                    {mode === "catalog" ? "From Menu" : "Custom Service"}
                  </button>
                ))}
              </div>
            </div>

            {form.serviceMode === "catalog" ? (
              <Select value={form.serviceId} onValueChange={(v) => setForm((f) => ({ ...f, serviceId: v }))}>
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
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <Input
                  value={form.customServiceName}
                  onChange={(e) => setForm((f) => ({ ...f, customServiceName: e.target.value }))}
                  placeholder="e.g. Party Hairstyling"
                />
                <Input
                  type="number"
                  min={0}
                  value={form.customServicePrice || ""}
                  onChange={(e) => setForm((f) => ({ ...f, customServicePrice: +e.target.value }))}
                  placeholder="Price (PKR)"
                />
              </div>
            )}
          </div>

          {/* Amount — auto-filled from the selected/custom service, with an optional discount */}
          <div className="rounded-xl border border-brand-purple-100 bg-brand-purple-50/40 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Amount</span>
              <span className="font-semibold text-gray-900">{formatPrice(baseAmount)}</span>
            </div>
            <div className="mt-3">
              <Label className="text-xs text-gray-500">Discount (PKR) <span className="font-normal text-gray-400">— optional</span></Label>
              <Input
                type="number"
                min={0}
                max={baseAmount || undefined}
                value={form.discount || ""}
                onChange={(e) => setForm((f) => ({ ...f, discount: +e.target.value }))}
                placeholder="0"
                className="mt-1"
              />
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-brand-purple-100 pt-2.5">
              <span className="text-sm font-bold text-gray-700">Total Payable</span>
              <span className="text-base font-bold text-brand-magenta-600">{formatPrice(totalAmount)}</span>
            </div>
          </div>

          <div>
            <Label>Date <span className="text-red-500">*</span></Label>
            <Input
              type="date"
              value={form.date}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setForm({ ...form, date: e.target.value, timeSlot: "" })}
              className="mt-1"
            />
          </div>

          {/* Time slot grid — shows the moment a date is picked, already-booked
              and past slots are struck through and can't be selected. */}
          <div>
            <Label className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-brand-purple-500" />
              Time Slot <span className="text-red-500">*</span>
            </Label>
            {loadingSlots ? (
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
                    const booked = availability?.bookedSlots.includes(slot);
                    const past = isPastSlot(form.date, slot);
                    const disabled = booked || past;
                    const active = form.timeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={disabled}
                        title={booked ? "Already booked" : past ? "This time has passed" : undefined}
                        onClick={() => setForm((f) => ({ ...f, timeSlot: slot }))}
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
                {slots.length > 0 && slots.every((s) => availability?.bookedSlots.includes(s) || isPastSlot(form.date, s)) && (
                  <p className="mt-2 text-xs font-medium text-brand-magenta-600">
                    No slots left on this date. Please pick another date.
                  </p>
                )}
              </>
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
  const { data: bookings } = useMerchantBookings();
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
      .filter(
        (b) =>
          !q ||
          (b.clientName ?? "").toLowerCase().includes(q) ||
          (b.bookingRef ?? "").toLowerCase().includes(q)
      );
  }, [list, activeTab, search]);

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

      {/* Status tabs — accepted / pending / rejected bookings stay in their own section */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-brand-purple-100 bg-brand-purple-50/50 p-1.5">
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

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Inbox className="h-8 w-8 text-gray-300" />
          <p className="font-semibold text-gray-600">No bookings in this section</p>
          <p className="text-sm text-gray-400">
            {activeTab === "PENDING"
              ? "New appointment requests will appear here for you to accept or reject."
              : "Try a different tab or search term."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              busy={updateStatus.isPending}
              onStatusChange={handleStatusChange}
            />
          ))}
        </div>
      )}

      <AddCustomBookingModal open={customBookingOpen} onClose={() => setCustomBookingOpen(false)} />
    </div>
  );
}
