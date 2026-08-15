"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CalendarDays, CalendarClock, ClipboardList, CheckCircle2, XCircle,
  MapPin, Clock, Users, Scissors, History, CalendarX2, Info, Ban,
  Phone, Mail, AlertTriangle, Compass,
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

const TABS: { key: TabKey; label: string; icon: typeof ClipboardList }[] = [
  { key: "all", label: "All Bookings", icon: ClipboardList },
  { key: "requests", label: "My Request", icon: CalendarClock },
  { key: "accepted", label: "Accepted Req", icon: CheckCircle2 },
  { key: "rejected", label: "Rejected Booking", icon: Ban },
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
    <div className="rounded-2xl bg-white px-6 py-5 text-center shadow-sm ring-1 ring-black/5">
      <Icon className={cn("mx-auto h-6 w-6", color)} />
      <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">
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

/* ── Card: accepted / completed ───────────────────────────────────────────── */
function BookingCard({ booking }: { booking: Booking }) {
  const { date, time } = formatDateTime(booking.slotTime);
  const completed = booking.status === "COMPLETED";
  const countdown = useCountdown(completed ? undefined : booking.slotTime);
  const serviceNames = booking.services.map((s) => s.name).join(", ");

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 md:flex-row">
      <div className="relative h-44 w-full shrink-0 md:h-auto md:w-72">
        <SalonThumb booking={booking} />
        <span
          className={cn(
            "absolute left-3 top-3 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white",
            completed ? "bg-brand-purple-600" : "bg-emerald-500"
          )}
        >
          {completed ? "Completed" : "Accepted"}
        </span>
      </div>

      <div className="flex-1 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{booking.salon.name}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {booking.salon.address || booking.salon.area}
            </p>
            <SalonContactRow salon={booking.salon} />
          </div>
          <div className="shrink-0 text-right">
            <p className="text-lg font-bold text-brand-purple-700">
              {formatPrice(booking.priceBreakdown.total)}
            </p>
            <p className="text-xs text-gray-500">
              {completed ? `Completed on ${date}` : "Payment at salon"}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-purple-50">
              {completed ? (
                <History className="h-4 w-4 text-brand-purple-600" />
              ) : (
                <CalendarDays className="h-4 w-4 text-brand-purple-600" />
              )}
            </span>
            <div>
              <p className="text-xs text-gray-400">{completed ? "Past Visit" : "Date & Time"}</p>
              <p className="text-sm font-semibold text-gray-800">{date}, {time}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-purple-50">
              {completed ? (
                <Scissors className="h-4 w-4 text-brand-purple-600" />
              ) : (
                <Users className="h-4 w-4 text-brand-purple-600" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs text-gray-400">
                {completed ? "Service" : `Services (${booking.services.length})`}
              </p>
              <p className="truncate text-sm font-semibold text-gray-800">
                {serviceNames || ""}
              </p>
            </div>
          </div>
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
          <div className="flex items-center gap-4">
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
    <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
            <SalonThumb booking={booking} />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Pending Approval
            </span>
            <h3 className="mt-1.5 text-xl font-bold text-gray-900">{booking.salon.name}</h3>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {booking.salon.address || booking.salon.area}
            </p>
            <SalonContactRow salon={booking.salon} />
          </div>
        </div>

        <div className="shrink-0 rounded-xl bg-[#FBF1F3] px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
            Booking Slot
          </p>
          <p className="mt-0.5 flex items-center gap-2 text-sm font-bold text-gray-900">
            <CalendarDays className="h-4 w-4 text-brand-purple-600" />
            {date} at {time}
          </p>
        </div>
      </div>

      {/* Person breakdown */}
      <div className="mt-5 rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-bold text-gray-900">
            Person 1{event && <span className="font-normal text-gray-500"> ({event})</span>}
          </p>
          <p className="shrink-0 text-sm font-bold text-brand-purple-700">
            {formatPrice(booking.priceBreakdown.total)}
          </p>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {booking.services.length > 0 ? (
            booking.services.map((s) => (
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
      </div>

      <div className="mt-5 flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-xs text-gray-500">Total Estimated Price</p>
            <p className="text-xl font-extrabold text-brand-purple-700">
              {formatPrice(booking.priceBreakdown.total)}
            </p>
          </div>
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
            <p className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
              <Info className="h-3.5 w-3.5 shrink-0" />
              Parlour usually responds within 30–60 minutes ·{" "}
              <span className="font-semibold text-gray-700">{formatCountdownClock(remainingMs)} left</span>
            </p>
          )}
        </div>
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
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
      <div className="flex flex-col gap-4 p-5 md:flex-row">
        <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl md:w-48">
          <SalonThumb booking={booking} grayscale />
        </div>

        <div className="flex-1">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900">{booking.salon.name}</h3>
              <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {booking.salon.address || booking.salon.area}
              </p>
            </div>
            <span className="shrink-0 rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">
              Request Declined
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl bg-gray-50 px-4 py-3 sm:grid-cols-3">
            <div>
              <p className="text-xs text-gray-400">Date</p>
              <p className="text-sm font-semibold text-gray-800">{date}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Time</p>
              <p className="text-sm font-semibold text-gray-800">{time}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Services</p>
              <p className="truncate text-sm font-semibold text-gray-800">
                {booking.services.map((s) => s.name).join(", ") || ""}
              </p>
            </div>
          </div>

          {reason && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Reason: {reason}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 border-t bg-white px-5 py-3">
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
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
      <div className="flex gap-4 p-5">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
          <SalonThumb booking={first} />
        </div>
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple-50 px-2.5 py-1 text-xs font-semibold text-brand-purple-700">
            <Users className="h-3 w-3" /> Party of {group.length}
          </span>
          <h3 className="mt-1.5 text-xl font-bold text-gray-900">{first.salon.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {first.salon.address || first.salon.area}
          </p>
          <SalonContactRow salon={first.salon} />
        </div>
      </div>

      <div className="space-y-3 border-t px-5 py-4">
        {group.map((b, i) => {
          const { date, time } = formatDateTime(b.slotTime);
          const event = eventFromNotes(b.notes);
          const reason = reasonFromNotes(b.notes);
          const pending = isRequest(b);
          const accepted = isAccepted(b);
          const rejected = isRejected(b);
          const completed = b.status === "COMPLETED";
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
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
                    pending
                      ? "bg-amber-50 text-amber-700"
                      : accepted
                        ? "bg-emerald-50 text-emerald-700"
                        : completed
                          ? "bg-brand-purple-50 text-brand-purple-700"
                          : "bg-red-50 text-red-600"
                  )}
                >
                  {pending ? "Pending" : accepted ? "Accepted" : completed ? "Completed" : "Declined"}
                </span>
              </div>

              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500">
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

              <div className="mt-3 flex items-center justify-between gap-3 border-t pt-2.5">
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
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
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
    <div className="min-h-screen bg-[#FBF4F1] py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-xl font-bold text-gray-900">Manage Your Bookings</h1>
        <p className="mt-1 text-sm text-gray-600">
          Track, modify, and view your professional beauty appointments.
        </p>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={CalendarDays} label="Total" value={stats.total} color="text-brand-purple-600" />
          <StatCard icon={CalendarClock} label="My Requests" value={stats.requests} color="text-amber-500" />
          <StatCard icon={CheckCircle2} label="Accepted" value={stats.accepted} color="text-emerald-500" />
          <StatCard icon={XCircle} label="Rejected" value={stats.rejected} color="text-red-500" />
        </div>

        {/* Next appointment */}
        {nextBooking && (
          <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-brand-purple-700 to-brand-purple-500 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20">
                <CalendarClock className="h-6 w-6 text-white" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                  Next Appointment
                </p>
                <p className="mt-0.5 font-bold text-white">{nextBooking.salon.name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/90">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDateTime(nextBooking.slotTime).date}
                  </span>
                  <span className="text-white/40">|</span>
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
              <div className="rounded-xl bg-white/15 px-6 py-3 text-center">
                <p className="text-sm font-medium text-white">Next Booking in:</p>
                <div className="mt-1 flex items-start gap-3">
                  {[
                    { v: countdown.days, l: "Day" },
                    { v: countdown.hours, l: "Hrs" },
                    { v: countdown.mins, l: "Mins" },
                    { v: countdown.secs, l: "Secs" },
                  ].map((u, i) => (
                    <div key={u.l} className="flex items-start gap-3">
                      {i > 0 && <span className="text-xl font-bold text-white/50">:</span>}
                      <div>
                        <p className="text-2xl font-bold leading-none text-white">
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

        {/* Tabs */}
        <div className="mt-8 flex gap-2 overflow-x-auto border-b border-gray-200">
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
                  "flex shrink-0 items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium transition-colors",
                  active
                    ? "border-brand-purple-600 text-brand-purple-700"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                    active ? "bg-brand-purple-100 text-brand-purple-700" : "bg-gray-100 text-gray-500"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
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
