"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, ArrowRight, Info, X, User, Pencil, Calendar, Clock,
  UserPlus, Send, CheckCircle2, Check, Ban,
} from "lucide-react";
import { bookingsApi, salonsApi } from "@/lib/api-client";
import { useToastStore } from "@/store/toastStore";
import { useAuthStore } from "@/store/authStore";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { DatePickerField } from "@/components/booking/DatePickerField";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { savePendingBooking } from "@/lib/pending-booking";
import { salonCoverImage } from "@/lib/salon-images";
import { cn, formatPrice } from "@/lib/utils";
import type { Salon, Service, PublicStaff } from "@/types";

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
  eventType: string;
  stylistId: string; // "" = no preference / any available
  date: string; // yyyy-mm-dd
  slot: string; // "02:00 PM"
}

function emptyPerson(): BookingPerson {
  return {
    id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    serviceIds: [],
    eventType: EVENT_TYPES[0],
    stylistId: "",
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
  /** True when the services fetch failed (after retries) — shown instead of
   *  the misleading "no services" message, with a way to try again. */
  servicesError?: boolean;
  onRetryServices?: () => void;
  /** Pre-select these services on step 1 (e.g. picked on the salon page). */
  initialServiceIds?: string[];
  /** The salon's roster — shown as an optional "Preferred Staff" picker on
   * step 1. Omitted (or empty) simply hides that field. */
  staff?: PublicStaff[];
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
  servicesError = false,
  onRetryServices,
  initialServiceIds = [],
  staff = [],
}: BookingWizardProps) {
  const router = useRouter();
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();
  const userPhone = useAuthStore((s) => s.user?.phone);

  const [step, setStep] = useState<Step>(1);
  const [people, setPeople] = useState<BookingPerson[]>([]);
  const [draft, setDraft] = useState<BookingPerson>(() => ({
    ...emptyPerson(),
    serviceIds: initialServiceIds,
  }));
  /** index in `people` being edited, or null when adding a new person */
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Which slots on the currently-picked date are already booked by someone
  // else — refetched every time the date changes, and kept fresh (staleTime:
  // 0) since another client could take a slot between opening the wizard and
  // hitting Submit. The actual guarantee is server-side (bookings.service.ts
  // re-checks on create) — this is just so a client never taps an
  // already-taken slot in the first place.
  const { data: bookedSlotIso } = useQuery({
    queryKey: ["salon-booked-slots", salon.id, draft.date],
    queryFn: () => salonsApi.bookedSlots(salon.id, draft.date).then((r) => r.data),
    enabled: Boolean(draft.date),
    staleTime: 0,
  });
  const bookedSlotSet = useMemo(() => new Set(bookedSlotIso ?? []), [bookedSlotIso]);

  // Days of week the salon has marked as closed in its working hours (parlour
  // Settings/onboarding) — the date picker below blocks those out entirely,
  // instead of letting a client pick a day the salon can't actually take them.
  const closedWeekdays = useMemo(
    () => (salon.workingHours ?? []).filter((h) => h.isOffDay).map((h) => h.dayOfWeek),
    [salon.workingHours]
  );

  const serviceById = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services]
  );
  const staffById = useMemo(
    () => new Map(staff.map((s) => [s.id, s])),
    [staff]
  );

  // Category tabs for Step 1 — mirrors the salon page's ServiceTabs so
  // services aren't one long undifferentiated list here too.
  const categories = useMemo(
    () => Array.from(new Set(services.map((s) => s.category))),
    [services]
  );
  const [activeCategory, setActiveCategory] = useState("");

  // Whenever the wizard opens, (1) pre-check whatever services are already
  // in the cart and (2) land on whichever category the service the visitor
  // actually clicked "Add" for belongs to — e.g. clicking "Hair Cut" on the
  // salon page then "Book Now" should open straight into "Hair Care" with
  // Hair Cut already checked, not an empty Step 1 they have to redo.
  //
  // `draft`'s serviceIds are only seeded from `initialServiceIds` once, in
  // useState's initializer — services added to the cart *after* this
  // component first mounted (which is any service added before the very
  // first "Book Now" click, since the wizard mounts once and just toggles
  // `open`) never made it into `draft` without this.
  //
  // Deliberately keyed on `open` alone: `initialServiceIds` is a fresh
  // array from the parent's `.map()` on every render, so depending on it
  // directly would re-run this (and stomp any tab/selection the visitor
  // picked by hand) on every unrelated re-render while the dialog is open.
  useEffect(() => {
    if (!open) return;
    const preselected = initialServiceIds
      .map((id) => serviceById.get(id))
      .find(Boolean);
    setActiveCategory(preselected?.category ?? categories[0] ?? "");
    setDraft((d) => ({ ...d, serviceIds: initialServiceIds }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Corrects the active tab whenever the category list changes while the
  // dialog stays open. The effect above only runs once per open() — if
  // services were still loading at that moment (slow network/high load), it
  // computed activeCategory from an empty `categories` list (→ ""). Services
  // that finish loading a moment later then never rendered: none of them
  // match a tab permanently stuck on "", so the step looked empty even
  // though `services.length > 0`. Leaves a manually-picked, still-valid tab
  // alone rather than resetting it every time.
  useEffect(() => {
    if (!open || categories.length === 0) return;
    setActiveCategory((prev) => (prev && categories.includes(prev) ? prev : categories[0]));
  }, [open, categories]);

  function priceOf(person: BookingPerson) {
    return person.serviceIds.reduce((sum, id) => sum + (serviceById.get(id)?.price ?? 0), 0);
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
    setStep(3);
  }

  // One booking per person (the API creates a single booking per call).
  // When there's more than one person, tag every call with the same
  // groupId so the parlour + client dashboards can render them as one
  // "party of N" container instead of scattering them as unrelated
  // bookings. Shared by the normal submit path and the complete-profile
  // handoff below (see handleSubmit) so both build the exact same payload.
  function buildBookingPayloads() {
    const groupId = people.length > 1 ? crypto.randomUUID() : undefined;
    return people.map((person) => ({
      salonId: salon.id,
      serviceIds: person.serviceIds,
      stylistId: person.stylistId || undefined,
      slotTime: toIso(person.date, person.slot),
      notes: `Event: ${person.eventType}`,
      groupId,
    }));
  }

  const submit = useMutation({
    meta: { silent: true }, // this mutation shows its own error toast below
    mutationFn: async () => {
      for (const payload of buildBookingPayloads()) {
        await bookingsApi.create(payload);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookings", "my"] });
      setStep("success");
    },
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
      // Google sign-ins never collect a phone number — the salon needs one
      // to actually confirm/contact the client, so send them to add it
      // before the booking can go through, instead of creating a booking
      // no one can be reached about. Save the finished selections first so
      // complete-profile can submit this exact booking the moment the
      // number is saved — the client shouldn't have to redo all 3 steps
      // just because this page unmounts on navigation.
      if (!userPhone) {
        savePendingBooking({
          salonSlug: salon.slug,
          salonName: salon.name,
          bookings: buildBookingPayloads(),
        });
        pushToast({
          variant: "info",
          title: "Add your WhatsApp number",
          description: "The salon needs a way to reach you to confirm this booking.",
        });
        router.push(`/complete-profile?redirect_to=${encodeURIComponent(`/salon/${salon.slug}`)}`);
        return;
      }
      submit.mutate();
    });
  }

  const stepNumber = step === "success" ? 3 : step;
  const canContinueStep1 = draft.serviceIds.length > 0;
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

                      {/* Everything picked so far, together in one place —
                          switching category tabs below only changes which
                          services are listed to pick from, not what's
                          already selected across every category. */}
                      {draft.serviceIds.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {draft.serviceIds.map((id) => {
                            const svc = serviceById.get(id);
                            if (!svc) return null;
                            return (
                              <span
                                key={id}
                                className="inline-flex items-center gap-1 rounded-full bg-[#FBF1F3] py-1 pl-2.5 pr-1.5 text-[11px] font-semibold text-[#8A4751] ring-1 ring-[#B8536B]/20"
                              >
                                {svc.name}
                                <button
                                  type="button"
                                  onClick={() => toggleService(id)}
                                  aria-label={`Remove ${svc.name}`}
                                  className="rounded-full p-0.5 hover:bg-[#B8536B]/10 hover:text-red-500"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {servicesLoading ? (
                        <div className="mt-2 flex h-14 items-center justify-center rounded-xl bg-[#FBF1F3] ring-1 ring-[#B8536B]/10">
                          <LoadingSpinner size="sm" label="Loading services…" />
                        </div>
                      ) : servicesError ? (
                        <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3.5 text-sm text-red-600 ring-1 ring-red-100">
                          <span>Couldn&apos;t load services. Please try again.</span>
                          {onRetryServices && (
                            <button
                              type="button"
                              onClick={onRetryServices}
                              className="shrink-0 font-semibold underline underline-offset-2 hover:text-red-700"
                            >
                              Retry
                            </button>
                          )}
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

                    {/* Event type — a preset dropdown ("Other" last), or —
                        picking "Other" swaps the very same field in place
                        into an empty text box instead of stacking a second
                        input underneath it. */}
                    <div>
                      <label className="text-sm font-semibold text-gray-800">
                        Event Type / Occasion
                      </label>
                      {EVENT_TYPES.includes(draft.eventType) ? (
                        <select
                          value={draft.eventType}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              eventType: e.target.value === "__custom__" ? "" : e.target.value,
                            }))
                          }
                          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm text-gray-800 outline-none focus:border-[#B8536B] focus:ring-2 focus:ring-[#B8536B]/20"
                        >
                          <option value="__custom__">Other (specify)…</option>
                          {EVENT_TYPES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      ) : (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            value={draft.eventType}
                            onChange={(e) => setDraft((d) => ({ ...d, eventType: e.target.value }))}
                            placeholder="Enter your event / occasion…"
                            autoFocus
                            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-[#B8536B] focus:ring-2 focus:ring-[#B8536B]/20"
                          />
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, eventType: EVENT_TYPES[0] }))}
                            className="shrink-0 rounded-xl border border-gray-200 px-3 py-3 text-xs font-semibold text-gray-500 hover:bg-gray-50"
                          >
                            List
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Preferred staff — optional, defaults to "no preference". */}
                    {staff.length > 0 && (
                      <div>
                        <label className="text-sm font-semibold text-gray-800">
                          Preferred Staff <span className="font-normal text-gray-400">(optional)</span>
                        </label>
                        <select
                          value={draft.stylistId}
                          onChange={(e) => setDraft((d) => ({ ...d, stylistId: e.target.value }))}
                          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm text-gray-800 outline-none focus:border-[#B8536B] focus:ring-2 focus:ring-[#B8536B]/20"
                        >
                          <option value="">No preference (any available)</option>
                          {staff.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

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
                          closedWeekdays={closedWeekdays}
                        />
                      </div>
                    </div>

                    {draft.date ? (
                      <div className="animate-in fade-in-0 slide-in-from-top-1 duration-300">
                        <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                          <Clock className="h-4 w-4 text-[#B8536B]" />
                          Available Slots
                        </label>
                        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                          {TIME_SLOTS.map((slot) => {
                            const active = draft.slot === slot;
                            const past = isSlotPast(draft.date, slot);
                            const booked = !past && bookedSlotSet.has(toIso(draft.date, slot));
                            const disabled = past || booked;
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={disabled}
                                onClick={() => setDraft((d) => ({ ...d, slot }))}
                                title={
                                  past
                                    ? "Bookings need at least 1 hour's notice"
                                    : booked
                                      ? "Someone else already booked this slot"
                                      : undefined
                                }
                                className={cn(
                                  "flex flex-col items-center gap-0.5 rounded-xl border px-3 py-3 text-sm font-medium transition-all",
                                  disabled
                                    ? "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300"
                                    : active
                                      ? "border-[#B8536B] bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-white shadow-md shadow-[#B8536B]/20"
                                      : "border-gray-200 bg-white text-gray-700 hover:border-[#B8536B]/40 hover:bg-[#FBF1F3]"
                                )}
                              >
                                <span className={disabled ? "line-through" : undefined}>{slot}</span>
                                {booked && (
                                  <span className="flex items-center gap-0.5 text-[10px] font-semibold normal-case text-gray-400">
                                    <Ban className="h-2.5 w-2.5" /> Booked
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {TIME_SLOTS.every((s) => isSlotPast(draft.date, s) || bookedSlotSet.has(toIso(draft.date, s))) ? (
                          <p className="mt-3 text-xs font-medium text-[#B8536B]">
                            No more slots left on this date. Please pick another date.
                          </p>
                        ) : (
                          !canContinueStep2 && (
                            <p className="mt-3 text-xs text-gray-400">
                              Pick a slot to continue.
                            </p>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400">
                        Pick a date above to see available time slots.
                      </p>
                    )}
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
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                              Event Type
                            </p>
                            <p className="text-sm text-gray-800">{person.eventType}</p>
                          </div>
                          {person.stylistId && staffById.get(person.stylistId) && (
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                Preferred Staff
                              </p>
                              <p className="text-sm text-gray-800">{staffById.get(person.stylistId)?.name}</p>
                            </div>
                          )}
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
                      onClick={() => {
                        // Step 2 always steps back to Step 1. On Step 1, if
                        // there's already at least one person committed, this
                        // is someone mid-way through "Add Another Person" who
                        // changed their mind — send them back to Review
                        // (discarding this in-progress draft) instead of
                        // closing the whole booking and losing everyone
                        // already added. Only close outright when there's
                        // truly nothing to go back to yet.
                        if (step === 2) { setStep(1); return; }
                        if (people.length > 0) {
                          setEditingIndex(null);
                          setStep(3);
                          return;
                        }
                        handleClose();
                      }}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      {step === 2 ? "Back" : people.length > 0 ? "Back to Review" : "Cancel"}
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
