"use client";
import { useMemo, useState } from "react";
import {
  Search, Plus, CalendarPlus, Check, X, Phone, Scissors, Clock, Inbox,
  Sparkles, Gem, ListFilter, CheckCircle2, XCircle,
} from "lucide-react";
import { useMerchantBookings, useUpdateBookingStatus } from "@/hooks/useMerchantBookings";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { servicesApi, merchantBookingsApi } from "@/lib/api-client";
import { cn, formatTime, formatDate, formatPrice, getInitials, parseBookingNotes } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
            {booking.serviceNames?.join(", ") || "—"}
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
        <span className="flex items-center gap-1 text-xs text-gray-400">
          <Phone className="h-3 w-3" /> {booking.clientPhone || "No phone"}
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
                <Sparkles className="h-3.5 w-3.5 text-brand-purple-500" />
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

/** Modal for manually entering walk-in / offline bookings. */
function AddCustomBookingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [form, setForm] = useState({
    clientName: "",
    clientPhone: "",
    service: "",
    date: new Date().toISOString().slice(0, 10),
    timeSlot: "10:00",
    paymentStatus: "CASH_PENDING" as string,
    amount: 0,
    notes: "",
  });

  // Fetch services for dropdown
  const { data: services } = useQuery<ParlourService[]>({
    queryKey: ["services"],
    queryFn: () => servicesApi.list().then((r) => r.data),
  });

  const createBooking = useMutation({
    mutationFn: (data: typeof form) =>
      merchantBookingsApi.list({ ...data, type: "MANUAL" }).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["merchant-bookings"] });
      pushToast({ variant: "success", title: "Booking added", description: "Custom booking has been recorded." });
      onClose();
    },
    onError: () => {
      pushToast({ variant: "error", title: "Failed", description: "Couldn't add the booking. Please try again." });
    },
  });

  function handleSubmit() {
    if (!form.clientName.trim()) {
      pushToast({ variant: "error", title: "Name required", description: "Please enter the customer name." });
      return;
    }
    if (!form.service) {
      pushToast({ variant: "error", title: "Service required", description: "Please select a service." });
      return;
    }
    if (!form.amount || form.amount <= 0) {
      pushToast({ variant: "error", title: "Amount required", description: "Please enter the booking amount." });
      return;
    }
    createBooking.mutate(form);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5 text-brand-purple-600" />
            Add Custom Booking
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-500 -mt-2 mb-2">Record a walk-in or offline booking manually.</p>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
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
                placeholder="+923xxxxxxxxx"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label>Selected Service <span className="text-red-500">*</span></Label>
            <select
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
              className="mt-1 w-full rounded-xl border px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none"
            >
              <option value="">Select a service…</option>
              {(services ?? []).map((s) => (
                <option key={s.id} value={s.name}>{s.name} — {formatPrice(s.price)}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Time Slot</Label>
              <Input
                type="time"
                value={form.timeSlot}
                onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Payment Status</Label>
              <select
                value={form.paymentStatus}
                onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
                className="mt-1 w-full rounded-xl border px-4 py-2.5 text-sm focus:border-brand-purple-400 focus:outline-none"
              >
                <option value="CASH_PENDING">Cash — Pending</option>
                <option value="CASH_PAID">Cash — Paid</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="EASYPAISA">Easypaisa</option>
                <option value="JAZZCASH">JazzCash</option>
              </select>
            </div>
            <div>
              <Label>Amount (PKR) <span className="text-red-500">*</span></Label>
              <Input
                type="number"
                value={form.amount || ""}
                onChange={(e) => setForm({ ...form, amount: +e.target.value })}
                placeholder="0"
                className="mt-1"
              />
            </div>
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
            <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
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
