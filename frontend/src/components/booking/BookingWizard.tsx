"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft, ArrowRight, Info, X, User, Pencil, Calendar, Clock,
  UserPlus, Send, CheckCircle2, Check,
} from "lucide-react";
import { bookingsApi } from "@/lib/api-client";
import { useToastStore } from "@/store/toastStore";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { DatePickerField } from "@/components/booking/DatePickerField";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { salonCoverImage } from "@/lib/salon-images";
import { cn, formatPrice } from "@/lib/utils";
import type { Salon, Service } from "@/types";

const EVENT_TYPES = [
  "Barat Event",
  "Walima",
  "Mehndi",
  "Nikkah",
  "Engagement",
  "Birthday / Party",
  "Personal Grooming",
];

const TIME_SLOTS = [
  "10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM",
  "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM",
  "06:00 PM", "07:00 PM", "08:00 PM",
];

const STEP_TITLES: Record<1 | 2 | 3, string> = {
  1: "Choose Your Services",
  2: "Pick a Date & Time",
  3: "Review & Confirm",
};

type Step = 1 | 2 | 3 | "success";

interface BookingPerson {
  id: string;
  serviceIds: string[];
  /** A one-off service not on the salon's menu — "Add custom service" in Step 1. */
  customServiceName: string;
  customServicePrice: number;
  isBridal: boolean;
  eventType: string;
  date: string; // yyyy-mm-dd
  slot: string; // "02:00 PM"
}

function emptyPerson(): BookingPerson {
  return {
    id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    serviceIds: [],
    customServiceName: "",
    customServicePrice: 0,
    isBridal: false,
    eventType: EVENT_TYPES[0],
    date: "",
    slot: "",
  };
}

/** "2026-10-24" + "02:00 PM" → ISO string */
function toIso(date: string, slot: string): string {
  const [time, meridiem] = slot.split(" ");
  const [hStr, mStr] = time.split(":");
  let hours = Number(hStr) % 12;
  if (meridiem === "PM") hours += 12;
  const d = new Date(`${date}T00:00:00`);
  d.setHours(hours, Number(mStr), 0, 0);
  return d.toISOString();
}

/**
 * A slot is unbookable once it's within the next hour (or already passed) —
 * walk-ins aside, the salon needs at least an hour's notice, so "right now"
 * isn't bookable even though it's technically still in the future. For any
 * date beyond today every slot is naturally well past that 1-hour line, so
 * this alone handles both "today, too soon" and "future dates are wide
 * open" without a separate isToday check.
 */
function isSlotPast(date: string, slot: string): boolean {
  if (!date) return false;
  const ONE_HOUR_MS = 60 * 60 * 1000;
  return new Date(toIso(date, slot)).getTime() < Date.now() + ONE_HOUR_MS;
}

function formatAppointment(date: string, slot: string): string {
  if (!date || !slot) return "";
  const d = new Date(`${date}T00:00:00`);
  return `${d.toLocaleDateString("en-PK", { month: "short", day: "numeric" })}, ${slot}`;
}

interface BookingWizardProps {
  open: boolean;
  onClose: () => void;
  salon: Salon;
  services: Service[];
  /** Show a loading state in step 1 while the parlour's services are being fetched. */
  servicesLoading?: boolean;
  /** Pre-select these services on step 1 (e.g. picked on the salon page). */
  initialServiceIds?: string[];
}

/** Numbered step indicator — circles connected by a line, filled/checked for
 * completed steps. Replaces a plain progress bar with something that reads
 * as an intentional multi-step flow at a glance. */
function StepIndicator({ current }: { current: 1 | 2 | 3 }) {
  return (
    <div className="mt-5 flex items-center">
      {([1, 2, 3] as const).map((n) => (
        <div key={n} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                n < current
                  ? "bg-white text-[#B8536B]"
                  : n === current
                    ? "bg-white text-[#B8536B] ring-4 ring-white/30"
                    : "bg-white/15 text-white/60"
              )}
            >
              {n < current ? <Check className="h-3.5 w-3.5" /> : n}
            </div>
            <span
              className={cn(
                "hidden text-[10px] font-semibold uppercase tracking-wider sm:block",
                n <= current ? "text-white" : "text-white/50"
              )}
            >
              {n === 1 ? "Services" : n === 2 ? "Schedule" : "Review"}
            </span>
          </div>
          {n < 3 && (
            <div
              className={cn(
                "mx-2 h-0.5 flex-1 rounded-full transition-colors",
                n < current ? "bg-white" : "bg-white/20"
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export function BookingWizard({
  open,
  onClose,
  salon,
  services,
  servicesLoading = false,
  initialServiceIds = [],
}: BookingWizardProps) {
  const router = useRouter();
  const pushToast = useToastStore((s) => s.push);
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();

  const [step, setStep] = useState<Step>(1);
  const [people, setPeople] = useState<BookingPerson[]>([]);
  const [draft, setDraft] = useState<BookingPerson>(() => ({
    ...emptyPerson(),
    serviceIds: initialServiceIds,
  }));
  /** index in `people` being edited, or null when adding a new person */
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  /** Whether the "Add custom service" mini-form is expanded in Step 1. */
  const [showCustomService, setShowCustomService] = useState(false);

  const serviceById = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services]
  );

  // Category tabs for Step 1 — mirrors the salon page's ServiceTabs so
  // services aren't one long undifferentiated list here too.
  const categories = useMemo(
    () => Array.from(new Set(services.map((s) => s.category))),
    [services]
  );
  const [activeCategory, setActiveCategory] = useState("");

  // Whenever the wizard opens, land on whichever category the service the
  // visitor actually clicked "Add" for belongs to — e.g. clicking "Hair Cut"
  // on the salon page then "Book Now" should open straight into "Hair Care",
  // not default to the first tab and make them go find it again.
  //
  // Deliberately keyed on `open` alone: `initialServiceIds` is a fresh
  // array from the parent's `.map()` on every render, so depending on it
  // directly would re-run this (and stomp any tab the visitor picked by
  // hand) on every unrelated re-render while the dialog is still open.
  useEffect(() => {
    if (!open) return;
    const preselected = initialServiceIds
      .map((id) => serviceById.get(id))
      .find(Boolean);
    setActiveCategory(preselected?.category ?? categories[0] ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function priceOf(person: BookingPerson) {
    const base = person.serviceIds.reduce((sum, id) => sum + (serviceById.get(id)?.price ?? 0), 0);
    return base + (person.customServiceName ? person.customServicePrice : 0);
  }

  const totalPrice = people.reduce((sum, p) => sum + priceOf(p), 0);

  function removePerson(index: number) {
    setPeople((prev) => prev.filter((_, i) => i !== index));
  }

  function reset() {
    setStep(1);
    setPeople([]);
    setDraft({ ...emptyPerson(), serviceIds: initialServiceIds });
    setEditingIndex(null);
    setShowCustomService(false);
  }

  function handleClose() {
    onClose();
    // Let the close animation finish before wiping state
    setTimeout(reset, 200);
  }

  function toggleService(id: string) {
    setDraft((d) => ({
      ...d,
      serviceIds: d.serviceIds.includes(id)
        ? d.serviceIds.filter((s) => s !== id)
        : [...d.serviceIds, id],
    }));
  }

  /** Commit the draft into the people list and move to review */
  function commitDraft() {
    setPeople((prev) => {
      if (editingIndex === null) return [...prev, draft];
      const next = [...prev];
      next[editingIndex] = draft;
      return next;
    });
    setEditingIndex(null);
    setDraft(emptyPerson());
    setShowCustomService(false);
    setStep(3);
  }

  const submit = useMutation({
    meta: { silent: true }, // this mutation shows its own error toast below
    mutationFn: async () => {
      // One booking per person (the API creates a single booking per call)
      for (const person of people) {
        await bookingsApi.create({
          salonId: salon.id,
          serviceIds: person.serviceIds,
          customServiceName: person.customServiceName || undefined,
          customServicePrice: person.customServiceName ? person.customServicePrice : undefined,
          slotTime: toIso(person.date, person.slot),
          notes: `Event: ${person.eventType} · Bridal Makeover: ${person.isBridal ? "Yes" : "No"}`,
        });
      }
    },
    onSuccess: () => setStep("success"),
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Could not submit your booking. Please try again.";
      pushToast({ variant: "error", title: "Booking failed", description: String(message) });
    },
  });

  function handleSubmit() {
    requireAuth(() => {
      if (people.length === 0) {
        pushToast({
          variant: "warning",
          title: "Nothing to book",
          description: "Add at least one person to submit a booking.",
        });
        return;
      }
      submit.mutate();
    });
  }

  const stepNumber = step === "success" ? 3 : step;
  const canContinueStep1 =
    draft.serviceIds.length > 0 || Boolean(draft.customServiceName.trim() && draft.customServicePrice > 0);
  const canContinueStep2 = Boolean(draft.date && draft.slot);

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && handleClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[95vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl bg-white shadow-2xl data-[state=open]:animate-in data-[state=open]:zoom-in-95">
          {step === "success" ? (
            /* ── Success ── */
            <div className="flex flex-col items-center justify-center px-8 py-20 text-center">
              <Dialog.Title className="sr-only">Booking request sent</Dialog.Title>
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#B8536B]/10 to-[#E8A5AE]/10">
                <CheckCircle2 className="h-11 w-11 fill-[#B8536B] text-white" />
              </div>
              <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
                Booking Request Sent!
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-gray-600">
                Your booking request has been submitted to{" "}
                <span className="font-semibold text-[#B8536B]">{salon.name}</span>. You&apos;ll
                be notified as soon as they confirm your appointment.
              </p>
              <div className="mt-8 flex gap-3">
                <button
                  onClick={handleClose}
                  className="rounded-xl border border-gray-300 px-6 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    handleClose();
                    router.push("/appointments");
                  }}
                  className="rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#B8536B]/20 transition-all hover:from-[#A05A65] hover:to-[#B8536B]"
                >
                  View My Bookings
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* ── Header — salon context + step indicator, on a rose-gold
                   panel so the flow reads as a dedicated luxury experience
                   rather than a generic form ── */}
              <div className="relative shrink-0 bg-gradient-to-br from-[#B8536B] to-[#A05A65] px-6 pb-6 pt-6 sm:px-8">
                <Dialog.Close
                  className="absolute right-4 top-4 rounded-full p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </Dialog.Close>

                <div className="flex items-center gap-3 pr-8">
                  {/* Parlour logo — falls back to the cover photo only for
                      salons that haven't uploaded a logo yet, so the badge
                      is never blank. Logos get a white backing + contain
                      fit since they're rarely full-bleed square like a
                      cover photo. */}
                  <div
                    className={cn(
                      "relative h-11 w-11 shrink-0 overflow-hidden rounded-xl ring-2 ring-white/30",
                      salon.logoUrl && "bg-white"
                    )}
                  >
                    <Image
                      src={salon.logoUrl || salonCoverImage(salon)}
                      alt={`${salon.name} logo`}
                      fill
                      sizes="44px"
                      className={salon.logoUrl ? "object-contain p-1" : "object-cover"}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/70">
                      Booking at
                    </p>
                    <p className="truncate text-sm font-bold text-white">{salon.name}</p>
                  </div>
                </div>

                <Dialog.Title className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {STEP_TITLES[stepNumber]}
                </Dialog.Title>

                <StepIndicator current={stepNumber} />
              </div>

              {/* ── Body ── */}
              <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
                {/* ── STEP 1 ── */}
                {step === 1 && (
                  <div className="space-y-5">
                    <div>
                      <div className="flex items-baseline justify-between">
                        <label className="text-sm font-semibold text-gray-800">
                          Select Services
                        </label>
                        {draft.serviceIds.length > 0 && (
                          <span className="text-xs font-medium text-[#B8536B]">
                            {draft.serviceIds.length} selected
                          </span>
                        )}
                      </div>

                      {servicesLoading ? (
                        <div className="mt-2 flex h-14 items-center justify-center rounded-xl bg-[#FBF1F3] ring-1 ring-[#B8536B]/10">
                          <LoadingSpinner size="sm" label="Loading services…" />
                        </div>
                      ) : services.length === 0 ? (
                        <div className="mt-2 rounded-xl bg-[#FBF1F3] px-4 py-3.5 text-sm text-gray-500 ring-1 ring-[#B8536B]/10">
                          No services available for this parlour yet.
                        </div>
                      ) : (
                        <>
                          {/* Category tabs — lands on whichever category the
                              pre-selected service belongs to (see the effect
                              above), so "Add"-ing a Hair Cut then booking
                              opens straight into Hair Care, not tab 1. */}
                          {categories.length > 1 && (
                            <div className="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                              {categories.map((cat) => (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => setActiveCategory(cat)}
                                  className={cn(
                                    "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                                    cat === activeCategory
                                      ? "border-[#B8536B] bg-[#B8536B] text-white"
                                      : "border-gray-200 text-gray-600 hover:border-[#B8536B]/40 hover:bg-[#FBF1F3]"
                                  )}
                                >
                                  {cat}
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="mt-2 max-h-72 space-y-2 overflow-y-auto pr-1">
                          {services.filter((s) => s.category === activeCategory).map((s) => {
                            const selected = draft.serviceIds.includes(s.id);
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => toggleService(s.id)}
                                aria-pressed={selected}
                                className={cn(
                                  "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all",
                                  selected
                                    ? "border-[#B8536B] bg-[#FBF1F3] ring-1 ring-[#B8536B]"
                                    : "border-gray-200 hover:border-[#B8536B]/40 hover:bg-[#FBF1F3]/40"
                                )}
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <div
                                    className={cn(
                                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
                                      selected ? "border-[#B8536B] bg-[#B8536B]" : "border-gray-300"
                                    )}
                                  >
                                    {selected && <Check className="h-3.5 w-3.5 text-white" />}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-gray-900">{s.name}</p>
                                    <p className="flex items-center gap-1 text-xs text-gray-500">
                                      <Clock className="h-3 w-3" />
                                      {s.durationMins} mins
                                    </p>
                                  </div>
                                </div>
                                <span className="shrink-0 text-sm font-bold text-[#B8536B]">
                                  {formatPrice(s.price)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        </>
                      )}
                    </div>

                    {/* Custom service — anything not on the salon's published menu */}
                    <div>
                      {draft.customServiceName || showCustomService ? (
                        <div className="rounded-xl border border-gray-200 p-3.5">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                              Custom Service
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setDraft((d) => ({ ...d, customServiceName: "", customServicePrice: 0 }));
                                setShowCustomService(false);
                              }}
                              aria-label="Remove custom service"
                              className="text-gray-400 hover:text-red-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px]">
                            <input
                              value={draft.customServiceName}
                              onChange={(e) => setDraft((d) => ({ ...d, customServiceName: e.target.value }))}
                              placeholder="e.g. Party Hairstyling"
                              className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#B8536B]"
                            />
                            <input
                              type="number"
                              min={0}
                              value={draft.customServicePrice || ""}
                              onChange={(e) => setDraft((d) => ({ ...d, customServicePrice: +e.target.value }))}
                              placeholder="Price (PKR)"
                              className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#B8536B]"
                            />
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowCustomService(true)}
                          className="text-sm font-semibold text-[#B8536B] hover:underline"
                        >
                          + Add a custom service
                        </button>
                      )}
                    </div>

                    {/* Bridal toggle */}
                    <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 px-4 py-3.5">
                      <div>
                        <p className="text-sm font-bold text-gray-900">Bridal Makeover</p>
                        <p className="text-xs text-gray-600">
                          Is this booking specifically for a Dulhan/Groom?
                        </p>
                      </div>
                      <button
                        onClick={() => setDraft((d) => ({ ...d, isBridal: !d.isBridal }))}
                        role="switch"
                        aria-checked={draft.isBridal}
                        aria-label="Bridal makeover"
                        className={cn(
                          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                          draft.isBridal ? "bg-[#B8536B]" : "bg-gray-300"
                        )}
                      >
                        <span
                          className={cn(
                            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                            draft.isBridal ? "left-5" : "left-0.5"
                          )}
                        />
                      </button>
                    </div>

                    {/* Event type */}
                    <div>
                      <label className="text-sm font-semibold text-gray-800">
                        Event Type / Occasion
                      </label>
                      <select
                        value={EVENT_TYPES.includes(draft.eventType) ? draft.eventType : "__custom__"}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            eventType: e.target.value === "__custom__" ? "" : e.target.value,
                          }))
                        }
                        className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm text-gray-800 outline-none focus:border-[#B8536B] focus:ring-2 focus:ring-[#B8536B]/20"
                      >
                        {EVENT_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                        <option value="__custom__">Other (specify)…</option>
                      </select>
                      {!EVENT_TYPES.includes(draft.eventType) && (
                        <input
                          value={draft.eventType}
                          onChange={(e) => setDraft((d) => ({ ...d, eventType: e.target.value }))}
                          placeholder="Enter your event / occasion…"
                          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#B8536B] focus:ring-2 focus:ring-[#B8536B]/20"
                        />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex gap-3 rounded-xl bg-[#FBF1F3] px-4 py-3.5">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B8536B]" />
                      <p className="text-xs leading-relaxed text-gray-600">
                        Premium bridal packages include a complimentary consultation and
                        personalized grooming kit. Selecting a wedding event unlocks exclusive
                        luxury suite access.
                      </p>
                    </div>
                  </div>
                )}

                {/* ── STEP 2 ── */}
                {step === 2 && (
                  <div className="space-y-6">
                    <div>
                      <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                        <Calendar className="h-4 w-4 text-[#B8536B]" />
                        Select Date
                      </label>
                      <div className="mt-2">
                        <DatePickerField
                          value={draft.date}
                          onChange={(date) =>
                            // Changing the date can un-block or re-block slots
                            // (e.g. moving off today), so drop any slot picked
                            // under the old date rather than silently keep an
                            // ineligible one selected.
                            setDraft((d) => ({ ...d, date, slot: "" }))
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                        <Clock className="h-4 w-4 text-[#B8536B]" />
                        Available Slots
                      </label>
                      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {TIME_SLOTS.map((slot) => {
                          const active = draft.slot === slot;
                          const disabled = isSlotPast(draft.date, slot);
                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={disabled}
                              onClick={() => setDraft((d) => ({ ...d, slot }))}
                              title={disabled ? "Bookings need at least 1 hour's notice" : undefined}
                              className={cn(
                                "rounded-xl border px-3 py-3 text-sm font-medium transition-all",
                                disabled
                                  ? "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300 line-through"
                                  : active
                                    ? "border-[#B8536B] bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-white shadow-md shadow-[#B8536B]/20"
                                    : "border-gray-200 bg-white text-gray-700 hover:border-[#B8536B]/40 hover:bg-[#FBF1F3]"
                              )}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                      {draft.date && TIME_SLOTS.every((s) => isSlotPast(draft.date, s)) ? (
                        <p className="mt-3 text-xs font-medium text-[#B8536B]">
                          No more slots left today (bookings need at least 1 hour's notice). Please pick another date.
                        </p>
                      ) : (
                        !canContinueStep2 && (
                          <p className="mt-3 text-xs text-gray-400">
                            Pick a date and a slot to continue.
                          </p>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* ── STEP 3 ── */}
                {step === 3 && (
                  <div className="space-y-4">
                    {people.map((person, i) => (
                      <div
                        key={person.id}
                        className="rounded-2xl border border-gray-200 p-5 transition-colors hover:border-[#B8536B]/30"
                      >
                        <div className="flex items-start justify-between">
                          <p className="flex items-center gap-2 font-bold text-gray-900">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FBF1F3] text-[#B8536B]">
                              <User className="h-3.5 w-3.5" />
                            </span>
                            Person {i + 1}
                          </p>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => {
                                setDraft(person);
                                setEditingIndex(i);
                                setShowCustomService(Boolean(person.customServiceName));
                                setStep(1);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B8536B] hover:underline"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit Details
                            </button>
                            <button
                              onClick={() => removePerson(i)}
                              aria-label={`Remove Person ${i + 1}`}
                              title="Remove this person"
                              className="rounded-full p-1 text-red-500 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {person.serviceIds.map((id) => (
                            <span
                              key={id}
                              className="rounded-full bg-[#FCE7EA] px-3 py-1 text-[11px] font-semibold text-[#8A4751]"
                            >
                              {serviceById.get(id)?.name ?? id}
                            </span>
                          ))}
                          {person.customServiceName && (
                            <span className="rounded-full bg-[#FCE7EA] px-3 py-1 text-[11px] font-semibold text-[#8A4751]">
                              {person.customServiceName} (custom)
                            </span>
                          )}
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                              Event Type
                            </p>
                            <p className="text-sm text-gray-800">{person.eventType}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                              Bridal Status
                            </p>
                            <p className="text-sm text-gray-800">
                              Bridal Makeover: {person.isBridal ? "Yes" : "No"}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                              Appointment
                            </p>
                            <p className="flex items-center gap-1.5 text-sm text-gray-800">
                              <Calendar className="h-3.5 w-3.5 text-[#B8536B]" />
                              {formatAppointment(person.date, person.slot)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                              Subtotal
                            </p>
                            <p className="text-sm font-semibold text-[#B8536B]">
                              {formatPrice(priceOf(person))}
                            </p>
                          </div>
                        </div>

                      </div>
                    ))}

                    {people.length === 0 && (
                      <p className="rounded-2xl border border-dashed border-gray-300 py-10 text-center text-sm text-gray-400">
                        No people added. Use “Add Another Person” to start.
                      </p>
                    )}

                    <button
                      onClick={() => {
                        setDraft(emptyPerson());
                        setEditingIndex(null);
                        setShowCustomService(false);
                        setStep(1);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#B8536B]/40 px-5 py-2.5 text-sm font-semibold text-[#B8536B] transition-colors hover:bg-[#FBF1F3]"
                    >
                      <UserPlus className="h-4 w-4" />
                      Add Another Person
                    </button>
                  </div>
                )}
              </div>

              {/* ── Footer — stacks on mobile so the price block + buttons
                   never fight for the same row and overflow the screen ── */}
              <div className="flex shrink-0 flex-col gap-4 border-t border-gray-100 bg-gray-50/80 px-6 py-5 sm:px-8">
                {step === 3 ? (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                        Total Estimated Price
                      </p>
                      <p className="text-2xl font-extrabold text-gray-900">
                        {formatPrice(totalPrice)}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <button
                        onClick={() => setStep(2)}
                        className="w-full rounded-xl border border-[#B8536B]/40 bg-white px-5 py-2.5 text-sm font-semibold text-[#B8536B] transition-colors hover:bg-[#FBF1F3] sm:w-auto"
                      >
                        Back to Schedule
                      </button>
                      <button
                        onClick={handleSubmit}
                        disabled={submit.isPending || people.length === 0}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#B8536B]/20 transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                      >
                        {submit.isPending ? "Submitting…" : "Submit Booking"}
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => (step === 2 ? setStep(1) : handleClose())}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      {step === 2 ? "Back" : "Cancel"}
                    </button>
                    <button
                      onClick={() => (step === 1 ? setStep(2) : commitDraft())}
                      disabled={step === 1 ? !canContinueStep1 || servicesLoading : !canContinueStep2}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-7 py-3 text-sm font-semibold text-white shadow-md shadow-[#B8536B]/20 transition-all hover:from-[#A05A65] hover:to-[#B8536B] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next Step
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>

      {/* Login prompt for unauthenticated users */}
      <LoginPromptModal
        open={showLoginModal}
        onClose={closeLoginModal}
        redirectTo={`/salon/${salon.slug}`}
      />
    </Dialog.Root>
  );
}
