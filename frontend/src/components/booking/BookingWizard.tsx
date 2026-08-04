"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft, ArrowRight, Info, X, User, Pencil, Calendar,
  UserPlus, Send, CheckCircle2,
} from "lucide-react";
import { bookingsApi } from "@/lib/api-client";
import { useToastStore } from "@/store/toastStore";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import { useGuestGuard } from "@/hooks/useGuestGuard";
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

type Step = 1 | 2 | 3 | "success";

interface BookingPerson {
  id: string;
  serviceIds: string[];
  isBridal: boolean;
  eventType: string;
  date: string; // yyyy-mm-dd
  slot: string; // "02:00 PM"
}

function emptyPerson(): BookingPerson {
  return {
    id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    serviceIds: [],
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

function formatAppointment(date: string, slot: string): string {
  if (!date || !slot) return "—";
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

  const serviceById = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services]
  );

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

  const submit = useMutation({
    meta: { silent: true }, // this mutation shows its own error toast below
    mutationFn: async () => {
      // One booking per person (the API creates a single booking per call)
      for (const person of people) {
        await bookingsApi.create({
          salonId: salon.id,
          serviceIds: person.serviceIds,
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
  const canContinueStep1 = draft.serviceIds.length > 0;
  const canContinueStep2 = Boolean(draft.date && draft.slot);

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && handleClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[95vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl data-[state=open]:animate-in data-[state=open]:zoom-in-95">
          {step === "success" ? (
            /* ── Success ── */
            <div className="flex flex-col items-center justify-center px-8 py-20 text-center">
              <Dialog.Title className="sr-only">Booking request sent</Dialog.Title>
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
                <CheckCircle2 className="h-9 w-9 fill-green-500 text-white" />
              </div>
              <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
                Booking Request Sent Successfully!
              </h2>
              <p className="mt-3 max-w-md text-sm text-gray-600">
                Your booking request has been submitted to{" "}
                <span className="font-medium text-brand-purple-600">{salon.name}</span>. You
                will be notified once the parlour accepts your request.
              </p>
              <div className="mt-8 flex gap-3">
                <button
                  onClick={handleClose}
                  className="rounded-xl border border-gray-300 px-6 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    handleClose();
                    router.push("/appointments");
                  }}
                  className="rounded-xl bg-brand-purple-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-700"
                >
                  View My Bookings
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* ── Header + progress ── */}
              <div className="px-8 pt-7">
                <Dialog.Title className="text-2xl font-bold text-brand-purple-700">
                  {step === 1 && "Step 1: Choose Services & Customization"}
                  {step === 2 && "Step 2: Date & Appointment Slot"}
                  {step === 3 && "Step 3: Review Booking Details"}
                </Dialog.Title>
                <div className="mt-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
                  <span className="text-gray-400">Progress</span>
                  <span className="text-brand-purple-700">{stepNumber} of 3</span>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-brand-purple-600 transition-all duration-300"
                    style={{ width: `${(stepNumber / 3) * 100}%` }}
                  />
                </div>
              </div>

              <Dialog.Close
                className="absolute right-4 top-4 rounded-full p-1.5 text-gray-400 hover:bg-gray-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </Dialog.Close>

              {/* ── Body ── */}
              <div className="flex-1 overflow-y-auto px-8 py-6">
                {/* ── STEP 1 ── */}
                {step === 1 && (
                  <div className="space-y-5">
                    <div>
                      <label className="text-sm font-semibold text-gray-800">
                        Selected Services
                      </label>
                      {servicesLoading ? (
                        <div className="mt-2 flex h-14 items-center justify-center rounded-xl bg-brand-purple-50 ring-1 ring-brand-purple-100">
                          <LoadingSpinner size="sm" label="Loading services…" />
                        </div>
                      ) : services.length === 0 ? (
                        <div className="mt-2 rounded-xl bg-brand-purple-50 px-4 py-3.5 text-sm text-gray-500 ring-1 ring-brand-purple-100">
                          No services available for this parlour yet.
                        </div>
                      ) : (
                        <select
                          value=""
                          onChange={(e) => e.target.value && toggleService(e.target.value)}
                          className="mt-2 w-full rounded-xl bg-brand-purple-50 px-4 py-3.5 text-sm text-gray-800 outline-none ring-1 ring-brand-purple-100 focus:ring-2 focus:ring-brand-purple-300"
                        >
                          <option value="">Choose a service to add…</option>
                          {services
                            .filter((s) => !draft.serviceIds.includes(s.id))
                            .map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name} — {formatPrice(s.price)}
                              </option>
                            ))}
                        </select>
                      )}
                    </div>

                    {draft.serviceIds.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {draft.serviceIds.map((id) => (
                          <span
                            key={id}
                            className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple-100 px-3 py-1.5 text-xs font-semibold text-brand-purple-800"
                          >
                            {serviceById.get(id)?.name ?? id}
                            <button
                              onClick={() => toggleService(id)}
                              aria-label="Remove service"
                              className="rounded-full hover:text-brand-magenta-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Bridal toggle */}
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-brand-purple-50 px-4 py-3.5">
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
                          draft.isBridal ? "bg-brand-purple-600" : "bg-gray-300"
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
                        value={draft.eventType}
                        onChange={(e) => setDraft((d) => ({ ...d, eventType: e.target.value }))}
                        className="mt-2 w-full rounded-xl bg-brand-purple-50 px-4 py-3.5 text-sm text-gray-800 outline-none ring-1 ring-brand-purple-100 focus:ring-2 focus:ring-brand-purple-300"
                      >
                        {EVENT_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>

                    {/* Info */}
                    <div className="flex gap-3 rounded-xl bg-brand-purple-50/70 px-4 py-3.5">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-purple-600" />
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
                      <label className="text-sm font-semibold text-gray-800">Select Date</label>
                      <input
                        type="date"
                        value={draft.date}
                        min={new Date().toISOString().slice(0, 10)}
                        onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
                        className="mt-2 w-full rounded-xl bg-brand-purple-50 px-4 py-3.5 text-sm text-gray-800 outline-none ring-1 ring-brand-purple-100 focus:ring-2 focus:ring-brand-purple-300"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-semibold text-gray-800">
                        Available Slots
                      </label>
                      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {TIME_SLOTS.map((slot) => {
                          const active = draft.slot === slot;
                          return (
                            <button
                              key={slot}
                              onClick={() => setDraft((d) => ({ ...d, slot }))}
                              className={cn(
                                "rounded-xl px-3 py-3 text-sm font-medium transition-colors ring-1",
                                active
                                  ? "bg-brand-purple-600 text-white ring-brand-purple-600"
                                  : "bg-brand-purple-50 text-gray-700 ring-brand-purple-100 hover:bg-brand-purple-100"
                              )}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                      {!canContinueStep2 && (
                        <p className="mt-3 text-xs text-gray-400">
                          Pick a date and a slot to continue.
                        </p>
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
                        className="rounded-2xl border border-gray-200 p-5"
                      >
                        <div className="flex items-start justify-between">
                          <p className="flex items-center gap-2 font-bold text-gray-900">
                            <User className="h-4 w-4 text-brand-purple-700" />
                            Person {i + 1}
                          </p>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => {
                                setDraft(person);
                                setEditingIndex(i);
                                setStep(1);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-purple-700 hover:underline"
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
                              className="rounded-full bg-brand-purple-100 px-3 py-1 text-[11px] font-semibold text-brand-purple-800"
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
                              <Calendar className="h-3.5 w-3.5 text-brand-purple-600" />
                              {formatAppointment(person.date, person.slot)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                              Subtotal
                            </p>
                            <p className="text-sm font-semibold text-brand-purple-700">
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
                      className="inline-flex items-center gap-2 rounded-xl border border-brand-purple-400 px-5 py-2.5 text-sm font-semibold text-brand-purple-700 hover:bg-brand-purple-50"
                    >
                      <UserPlus className="h-4 w-4" />
                      Add Another Person
                    </button>
                  </div>
                )}
              </div>

              {/* ── Footer ── */}
              <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#FDF2F4] to-[#F4E1D2]/30 px-8 py-5">
                {step === 3 ? (
                  <>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                        Total Estimated Price
                      </p>
                      <p className="text-2xl font-extrabold text-gray-900">
                        {formatPrice(totalPrice)}{" "}
                        <span className="text-xs font-normal text-gray-500">incl. tax</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <button
                        onClick={() => setStep(2)}
                        className="rounded-xl border border-brand-purple-400 bg-white px-5 py-2.5 text-sm font-semibold text-brand-purple-700 hover:bg-brand-purple-50"
                      >
                        Back to Schedule
                      </button>
                      <button
                        onClick={handleSubmit}
                        disabled={submit.isPending || people.length === 0}
                        className="inline-flex items-center gap-2 rounded-xl bg-brand-purple-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submit.isPending ? "Submitting…" : "Submit Booking"}
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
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
                      className="inline-flex items-center gap-2 rounded-full bg-brand-purple-700 px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next Step
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </>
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
