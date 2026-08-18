"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CalendarDays, CalendarClock, ClipboardList, CheckCircle2, XCircle,
  MapPin, Clock, Users, Scissors, History, CalendarX2, Info, Ban,
  Phone, Mail, AlertTriangle, Compass, ChevronDown, Check,
} from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { useMyBookings, useCancelBooking } from "@/hooks/useBookings";
import { useAuthStore } from "@/store/authStore";
import { useNow } from "@/hooks/useNow";
import { MOCK_BOOKINGS } from "@/lib/mock-data";
import { fallbackImageFor } from "@/lib/salon-images";
import { cn, formatPrice, whatsAppLink, formatDuration, formatCountdownClock } from "@/lib/utils";
import type { Booking } from "@/types";

// A parlour is expected to respond to a booking request within this window.
const RESPONSE_WINDOW_MINS = 60;

type CardStatus = "pending" | "accepted" | "completed" | "rejected";
const STATUS_STYLES: Record<CardStatus, { label: string; cls: string }> = {
  pending: { label: "Pending Approval", cls: "bg-amber-50 text-amber-700" },
  accepted: { label: "Accepted", cls: "bg-emerald-50 text-emerald-700" },
  completed: { label: "Completed", cls: "bg-brand-purple-50 text-brand-purple-700" },
  rejected: { label: "Declined", cls: "bg-red-50 text-red-600" },
};

/** A small pill badge — the one status indicator per card, replacing the
 *  mix of differently-styled badges each card type used to draw on its own. */
function StatusBadge({ status }: { status: CardStatus }) {
  const { label, cls } = STATUS_STYLES[status];
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold", cls)}>
      {label}
    </span>
  );
}

/** One icon + label + value — the shared building block for every card's
 *  date/services/etc. row, instead of each card type drawing its own
 *  differently-colored box for the same kind of information. */
function InfoItem({
  icon: Icon, label, value,
}: { icon: typeof CalendarDays; label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-purple-50">
        <Icon className="h-4 w-4 text-brand-purple-600" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="truncate text-sm font-semibold text-gray-800">{value}</p>
      </div>
    </div>
  );
}

/** Salon contact strip — phone/email as plain links, WhatsApp as a click-to-chat icon. */
function SalonContactRow({ salon }: { salon: Booking["salon"] }) {
  if (!salon.phone && !salon.contactEmail && !salon.whatsapp) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-500">
      {salon.phone && (
        <a href={`tel:${salon.phone}`} className="flex items-center gap-1.5 hover:text-brand-purple-700">
          <Phone className="h-3.5 w-3.5 shrink-0" />
          {salon.phone}
        </a>
      )}
      {salon.contactEmail && (
        <a href={`mailto:${salon.contactEmail}`} className="flex items-center gap-1.5 hover:text-brand-purple-700">
          <Mail className="h-3.5 w-3.5 shrink-0" />
          {salon.contactEmail}
        </a>
      )}
      {salon.whatsapp && (
        <a
          href={whatsAppLink(salon.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          title="Message on WhatsApp"
          className="flex items-center gap-1.5 rounded-full bg-green-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-transform hover:scale-105 hover:bg-green-600"
        >
          <WhatsAppIcon className="h-4 w-4 shrink-0" />
          WhatsApp
        </a>
      )}
    </div>
  );
}

type TabKey = "all" | "requests" | "accepted" | "rejected";

// Short labels — this row must fit all four tabs on one line on mobile
// without horizontal scrolling, so no "Bookings"/"Req"/"Booking" suffixes.
const TABS: { key: TabKey; label: string; icon: typeof ClipboardList }[] = [
  { key: "all", label: "All", icon: ClipboardList },
  { key: "requests", label: "Requests", icon: CalendarClock },
  { key: "accepted", label: "Accepted", icon: CheckCircle2 },
  { key: "rejected", label: "Rejected", icon: Ban },
];

const isRequest = (b: Booking) => b.status === "PENDING" || b.status === "AWAITING_SLOT";
const isAccepted = (b: Booking) => b.status === "CONFIRMED";
const isRejected = (b: Booking) => b.status === "CANCELLED";

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" }),
    time: d.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true }),
  };
}

/** Pulls "Event: X" out of the notes the booking wizard writes. */
function eventFromNotes(notes?: string) {
  const match = notes?.match(/Event:\s*([^·]+)/);
  return match?.[1]?.trim();
}
function reasonFromNotes(notes?: string) {
  const match = notes?.match(/Reason:\s*(.+)/);
  return match?.[1]?.trim();
}

/** Live countdown to a future date — ticks every second. */
function useCountdown(target?: string) {
  const now = useNow();

  if (!target) return null;
  const diff = new Date(target).getTime() - now;
  if (diff <= 0) return null;

  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    mins: Math.floor((diff / 60000) % 60),
    secs: Math.floor((diff / 1000) % 60),
  };
}

/**
 * Live "how long has the parlour taken to respond" timer for a pending
 * request — counts down the usual 60-minute response window, then flips to
 * an overdue state so the client can be nudged toward another parlour.
 */
function useResponseTimer(createdAt: string, windowMins = RESPONSE_WINDOW_MINS) {
  const now = useNow();
  const elapsedMs = Math.max(0, now - new Date(createdAt).getTime());
  const remainingMs = windowMins * 60_000 - elapsedMs;
  return { elapsedMs, remainingMs: Math.max(0, remainingMs), overdue: remainingMs <= 0 };
}

function StatCard({
  icon: Icon, label, value, color,
}: {
  icon: typeof CalendarDays; label: string; value: number; color: string;
}) {
  return (
    <div className="rounded-2xl bg-white px-4 py-4 text-center shadow-sm ring-1 ring-black/5 sm:px-6 sm:py-5">
      <Icon className={cn("mx-auto h-5 w-5 sm:h-6 sm:w-6", color)} />
      <p className="mt-2 truncate text-[11px] font-semibold uppercase tracking-wider text-gray-500 sm:text-xs">{label}</p>
      <p className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
        {String(value).padStart(2, "0")}
      </p>
    </div>
  );
}

function SalonThumb({ booking, grayscale }: { booking: Booking; grayscale?: boolean }) {
  const logoUrl = booking.salon.logoUrl;
  return (
    <div className={cn("relative h-full w-full", logoUrl && "bg-white")}>
      <Image
        src={logoUrl || fallbackImageFor({ id: booking.salon.id, name: booking.salon.name })}
        alt={booking.salon.name}
        fill
        sizes="(max-width: 768px) 100vw, 288px"
        className={cn(logoUrl ? "object-contain p-4" : "object-cover", grayscale && "grayscale")}
      />
    </div>
  );
}

/** Shared header used at the top of every card: thumbnail, salon name +
 *  address + contact row, and a status badge — the one consistent way every
 *  card introduces itself, instead of four different layouts. */
function CardHeader({
  booking, status, thumbSize = "sm",
}: { booking: Booking; status: CardStatus; thumbSize?: "sm" | "lg" }) {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-xl",
          thumbSize === "lg" ? "h-16 w-16" : "h-14 w-14"
        )}
      >
        <SalonThumb booking={booking} grayscale={status === "rejected"} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-lg font-bold text-gray-900">{booking.salon.name}</h3>
          <StatusBadge status={status} />
        </div>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{booking.salon.address || booking.salon.area}</span>
        </p>
        <SalonContactRow salon={booking.salon} />
      </div>
    </div>
  );
}

/* ── Card: accepted / completed ───────────────────────────────────────────── */
function BookingCard({ booking }: { booking: Booking }) {
  const { date, time } = formatDateTime(booking.slotTime);
  const completed = booking.status === "COMPLETED";
  const countdown = useCountdown(completed ? undefined : booking.slotTime);
  const serviceNames = booking.services.map((s) => s.name).join(", ");

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <CardHeader booking={booking} status={completed ? "completed" : "accepted"} />

      <div className="mt-4 grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-3">
        <InfoItem
          icon={completed ? History : CalendarDays}
          label={completed ? "Past Visit" : "Date & Time"}
          value={`${date}, ${time}`}
        />
        <InfoItem
          icon={completed ? Scissors : Users}
          label={completed ? "Service" : `Services (${booking.services.length})`}
          value={serviceNames || "—"}
        />
        <InfoItem
          icon={CalendarDays}
          label={completed ? "Amount Paid" : "Total"}
          value={formatPrice(booking.priceBreakdown.total)}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        {countdown ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple-50 px-3 py-1.5 text-xs font-semibold text-brand-purple-700">
            <Clock className="h-3.5 w-3.5" />
            Starts in {String(countdown.days).padStart(2, "0")}d :{" "}
            {String(countdown.hours).padStart(2, "0")}h :{" "}
            {String(countdown.mins).padStart(2, "0")}m :{" "}
            {String(countdown.secs).padStart(2, "0")}s
          </span>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-center gap-4">
          {completed ? (
            <>
              <Link
                href={`/salon/${booking.salon.slug}`}
                className="text-sm font-semibold text-gray-700 hover:underline"
              >
                Write Review
              </Link>
              <Link
                href={`/salon/${booking.salon.slug}`}
                className="rounded-xl bg-brand-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-800"
              >
                Book Again
              </Link>
            </>
          ) : (
            <>
              <a
                href={
                  booking.salon.lat && booking.salon.lng
                    ? `https://www.google.com/maps/dir/?api=1&destination=${booking.salon.lat},${booking.salon.lng}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        booking.salon.address || booking.salon.name
                      )}`
                }
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-brand-purple-700 hover:underline"
              >
                Get Directions
              </a>
              <Link
                href={`/salon/${booking.salon.slug}`}
                className="rounded-xl bg-brand-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-800"
              >
                View Details
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Card: pending request ────────────────────────────────────────────────── */
function RequestCard({ booking }: { booking: Booking }) {
  const { date, time } = formatDateTime(booking.slotTime);
  const cancel = useCancelBooking();
  const event = eventFromNotes(booking.notes);
  const { elapsedMs, remainingMs, overdue } = useResponseTimer(booking.createdAt);

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <CardHeader booking={booking} status="pending" />

      <div className="mt-4 grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-3">
        <InfoItem icon={CalendarDays} label="Date & Time" value={`${date}, ${time}`} />
        <InfoItem
          icon={Users}
          label={event ? `Services (${event})` : `Services (${booking.services.length})`}
          value={booking.services.map((s) => s.name).join(", ") || "No services listed"}
        />
        <InfoItem icon={ClipboardList} label="Total Estimated Price" value={formatPrice(booking.priceBreakdown.total)} />
      </div>

      <div className="mt-4 flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        {overdue ? (
          <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800 ring-1 ring-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              This parlour is taking longer than usual to respond (waiting {formatDuration(elapsedMs)}).{" "}
              <Link href="/find-parlour" className="inline-flex items-center gap-1 font-semibold underline hover:text-amber-900">
                <Compass className="h-3 w-3" /> Explore other parlours
              </Link>{" "}
              while you wait.
            </span>
          </div>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-gray-500">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Parlour usually responds within 30–60 minutes ·{" "}
            <span className="font-semibold text-gray-700">{formatCountdownClock(remainingMs)} left</span>
          </p>
        )}
        <div className="flex shrink-0 items-center gap-3">
          <button
            onClick={() => cancel.mutate(booking.id)}
            disabled={cancel.isPending}
            className="rounded-xl border border-red-400 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
          >
            {cancel.isPending ? "Cancelling…" : "Cancel Request"}
          </button>
          <Link
            href={`/salon/${booking.salon.slug}`}
            className="rounded-xl bg-brand-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-800"
          >
            Edit Request
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ── Card: rejected ───────────────────────────────────────────────────────── */
function RejectedCard({ booking }: { booking: Booking }) {
  const { date, time } = formatDateTime(booking.slotTime);
  const reason = reasonFromNotes(booking.notes);

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <CardHeader booking={booking} status="rejected" />

      <div className="mt-4 grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-3">
        <InfoItem icon={CalendarDays} label="Date" value={date} />
        <InfoItem icon={Clock} label="Time" value={time} />
        <InfoItem icon={Scissors} label="Services" value={booking.services.map((s) => s.name).join(", ") || "—"} />
      </div>

      {reason && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Reason: {reason}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-end gap-4 border-t pt-4">
        <Link
          href="/find-parlour"
          className="text-sm font-semibold text-brand-purple-700 hover:underline"
        >
          Explore Other Parlours
        </Link>
        <Link
          href={`/salon/${booking.salon.slug}`}
          className="rounded-xl bg-brand-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-800"
        >
          Re-book Different Slot
        </Link>
      </div>
    </div>
  );
}

/** Mobile-only tab picker: a single button showing the active tab that
 *  expands into a dropdown list on tap, instead of squeezing all four tabs
 *  into one cramped row. Desktop keeps the plain segmented row below it. */
function TabDropdown({
  tab, onChange, counts,
}: {
  tab: TabKey;
  onChange: (t: TabKey) => void;
  counts: Record<TabKey, number>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = TABS.find((t) => t.key === tab)!;

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div className="relative sm:hidden" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-brand-purple-700">
          <active.icon className="h-4 w-4 shrink-0" />
          {active.label}
          <span className="rounded-full bg-brand-purple-100 px-1.5 py-0.5 text-[10px] font-bold leading-none text-brand-purple-700">
            {counts[tab]}
          </span>
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-gray-400 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg"
        >
          {TABS.map(({ key, label, icon: Icon }) => {
            const isActive = key === tab;
            return (
              <button
                key={key}
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  onChange(key);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 px-4 py-3 text-left text-sm",
                  isActive ? "bg-brand-purple-50 font-semibold text-brand-purple-700" : "text-gray-700"
                )}
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  {isActive ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4 text-gray-400" />}
                </span>
                <span className="flex-1">{label}</span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                    isActive ? "bg-brand-purple-100 text-brand-purple-700" : "bg-gray-100 text-gray-500"
                  )}
                >
                  {counts[key]}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function renderCard(booking: Booking) {
  if (isRequest(booking)) return <RequestCard key={booking.id} booking={booking} />;
  if (isRejected(booking)) return <RejectedCard key={booking.id} booking={booking} />;
  return <BookingCard key={booking.id} booking={booking} />;
}

/* ── Card: multi-person booking (one wizard submission, several people) ──────
   Each person is still its own Booking row (so it can be accepted/cancelled
   independently) sharing a groupId — shown here as one container with a
   sub-card per person instead of scattering them across separate cards. */
function GroupedAppointmentCard({ group }: { group: Booking[] }) {
  const first = group[0];
  const cancel = useCancelBooking();

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">
          <SalonThumb booking={first} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="text-lg font-bold text-gray-900">{first.salon.name}</h3>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-purple-50 px-3 py-1 text-xs font-semibold text-brand-purple-700">
              <Users className="h-3 w-3" /> Party of {group.length}
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{first.salon.address || first.salon.area}</span>
          </p>
          <SalonContactRow salon={first.salon} />
        </div>
      </div>

      <div className="mt-4 space-y-3 border-t pt-4">
        {group.map((b, i) => {
          const { date, time } = formatDateTime(b.slotTime);
          const event = eventFromNotes(b.notes);
          const reason = reasonFromNotes(b.notes);
          const pending = isRequest(b);
          const accepted = isAccepted(b);
          const rejected = isRejected(b);
          const completed = b.status === "COMPLETED";
          const status: CardStatus = pending ? "pending" : accepted ? "accepted" : completed ? "completed" : "rejected";
          return (
            <div key={b.id} className="rounded-xl border border-gray-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-bold text-gray-900">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-purple-600 text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  Person {i + 1}
                  {event && <span className="font-normal text-gray-500"> ({event})</span>}
                </p>
                <StatusBadge status={status} />
              </div>

              <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
                <CalendarDays className="h-3.5 w-3.5" /> {date} at {time}
              </p>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {b.services.length > 0 ? (
                  b.services.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full bg-brand-purple-100 px-3 py-1 text-[11px] font-semibold text-brand-purple-800"
                    >
                      {s.name}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-400">No services listed</span>
                )}
              </div>

              {rejected && reason && (
                <p className="mt-2 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Reason: {reason}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-2.5">
                <span className="text-sm font-bold text-brand-purple-700">
                  {formatPrice(b.priceBreakdown.total)}
                </span>
                {pending && (
                  <button
                    onClick={() => cancel.mutate(b.id)}
                    disabled={cancel.isPending}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
                  >
                    {cancel.isPending ? "Cancelling…" : "Cancel"}
                  </button>
                )}
                {completed && (
                  <Link
                    href={`/salon/${first.salon.slug}`}
                    className="text-xs font-semibold text-brand-purple-700 hover:underline"
                  >
                    Write Review
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AppointmentsPage() {
  const { isAuthenticated } = useAuthStore();
  const { data: bookings, isLoading, isError } = useMyBookings();
  const [tab, setTab] = useState<TabKey>("all");

  const list = useMemo<Booking[]>(
    () => bookings ?? (isError ? MOCK_BOOKINGS : []),
    [bookings, isError]
  );

  const stats = useMemo(
    () => ({
      total: list.length,
      requests: list.filter(isRequest).length,
      accepted: list.filter(isAccepted).length,
      rejected: list.filter(isRejected).length,
    }),
    [list]
  );

  // Soonest upcoming confirmed booking drives the banner
  const nextBooking = useMemo(() => {
    const now = Date.now();
    return list
      .filter((b) => isAccepted(b) && new Date(b.slotTime).getTime() > now)
      .sort((a, b) => new Date(a.slotTime).getTime() - new Date(b.slotTime).getTime())[0];
  }, [list]);

  const countdown = useCountdown(nextBooking?.slotTime);

  const visible = useMemo(() => {
    if (tab === "requests") return list.filter(isRequest);
    if (tab === "accepted") return list.filter(isAccepted);
    if (tab === "rejected") return list.filter(isRejected);
    return list;
  }, [list, tab]);

  // Bookings from the same multi-person wizard submission share a groupId —
  // cluster them so they render as one "party" container instead of
  // scattering across separate cards.
  const visibleGroups = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of visible) {
      const key = b.groupId || b.id;
      const arr = map.get(key);
      if (arr) arr.push(b);
      else map.set(key, [b]);
    }
    return Array.from(map.values());
  }, [visible]);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <CalendarDays className="h-12 w-12 text-brand-purple-300" />
        <h2 className="text-xl font-bold text-gray-900">Sign in to view your bookings</h2>
        <Link
          href="/login?redirect_to=%2Fappointments"
          className="rounded-xl bg-brand-magenta-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF4F1] py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-xl font-bold text-gray-900">Manage Your Bookings</h1>
        <p className="mt-1 text-sm text-gray-600">
          Track, modify, and view your professional beauty appointments.
        </p>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard icon={CalendarDays} label="Total" value={stats.total} color="text-brand-purple-600" />
          <StatCard icon={CalendarClock} label="My Requests" value={stats.requests} color="text-amber-500" />
          <StatCard icon={CheckCircle2} label="Accepted" value={stats.accepted} color="text-emerald-500" />
          <StatCard icon={XCircle} label="Rejected" value={stats.rejected} color="text-red-500" />
        </div>

        {/* Next appointment */}
        {nextBooking && (
          <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-brand-purple-700 to-brand-purple-500 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6">
            <div className="flex items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 sm:h-12 sm:w-12">
                <CalendarClock className="h-5 w-5 text-white sm:h-6 sm:w-6" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                  Next Appointment
                </p>
                <p className="mt-0.5 truncate font-bold text-white">{nextBooking.salon.name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/90">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDateTime(nextBooking.slotTime).date}
                  </span>
                  <span className="hidden text-white/40 sm:inline">|</span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(nextBooking.slotTime).time}
                  </span>
                </p>
                {(nextBooking.salon.phone || nextBooking.salon.whatsapp) && (
                  <p className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-white/90">
                    {nextBooking.salon.phone && (
                      <a
                        href={`tel:${nextBooking.salon.phone}`}
                        className="flex items-center gap-1.5 hover:text-white"
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        {nextBooking.salon.phone}
                      </a>
                    )}
                    {nextBooking.salon.whatsapp && (
                      <a
                        href={whatsAppLink(nextBooking.salon.whatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Message on WhatsApp"
                        className="flex items-center gap-1.5 rounded-full bg-green-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-transform hover:scale-105 hover:bg-green-600"
                      >
                        <WhatsAppIcon className="h-4 w-4 shrink-0" />
                        WhatsApp
                      </a>
                    )}
                  </p>
                )}
              </div>
            </div>

            {countdown && (
              <div className="shrink-0 rounded-xl bg-white/15 px-5 py-3 text-center sm:px-6">
                <p className="text-sm font-medium text-white">Next Booking in:</p>
                <div className="mt-1 flex items-start justify-center gap-2 sm:gap-3">
                  {[
                    { v: countdown.days, l: "Day" },
                    { v: countdown.hours, l: "Hrs" },
                    { v: countdown.mins, l: "Mins" },
                    { v: countdown.secs, l: "Secs" },
                  ].map((u, i) => (
                    <div key={u.l} className="flex items-start gap-2 sm:gap-3">
                      {i > 0 && <span className="text-lg font-bold text-white/50 sm:text-xl">:</span>}
                      <div>
                        <p className="text-xl font-bold leading-none text-white sm:text-2xl">
                          {String(u.v).padStart(2, "0")}
                        </p>
                        <p className="mt-1 text-[10px] uppercase tracking-wider text-white/70">
                          {u.l}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tabs — a dropdown picker on mobile (one compact button instead of
            four squeezed-together labels), a plain segmented row from `sm`
            up where there's room for all four side by side. */}
        <div className="mt-8">
          <TabDropdown
            tab={tab}
            onChange={setTab}
            counts={{ all: stats.total, requests: stats.requests, accepted: stats.accepted, rejected: stats.rejected }}
          />
          <div className="hidden border-b border-gray-200 sm:grid sm:grid-cols-4">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              const count =
                key === "all" ? stats.total
                : key === "requests" ? stats.requests
                : key === "accepted" ? stats.accepted
                : stats.rejected;
              return (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={cn(
                    "flex min-w-0 items-center justify-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium transition-colors",
                    active
                      ? "border-brand-purple-600 text-brand-purple-700"
                      : "border-transparent text-gray-500 hover:text-gray-800"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                      active ? "bg-brand-purple-100 text-brand-purple-700" : "bg-gray-100 text-gray-500"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cards */}
        <div className="mt-6 space-y-5 pb-8">
          {isLoading ? (
            <LoadingSpinner className="py-20" label="Loading your bookings…" />
          ) : visible.length > 0 ? (
            visibleGroups.map((g) =>
              g.length > 1 ? (
                <GroupedAppointmentCard key={g[0].groupId} group={g} />
              ) : (
                renderCard(g[0])
              )
            )
          ) : (
            <EmptyState
              icon={CalendarX2}
              title="Nothing here yet"
              description="Bookings you make will show up in this tab."
              action={
                <Link
                  href="/find-parlour"
                  className="rounded-xl bg-brand-magenta-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
                >
                  Browse Parlours
                </Link>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
