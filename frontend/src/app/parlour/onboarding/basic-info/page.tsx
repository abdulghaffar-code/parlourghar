"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight, Building2, MapPin, Phone, KeyRound, Eye, EyeOff, CheckCircle2, Check,
  Images, Info, UserRound, FileText, Clock, ShieldCheck, Rocket,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { onboardingSchema, type OnboardingForm } from "@/lib/validators/onboarding";
import { useSubmitOnboarding } from "@/hooks/useOnboardingWizard";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { useToastStore } from "@/store/toastStore";
import { authApi } from "@/lib/api-client";
import { LocationPicker, type LocationValue } from "@/components/shared/LocationPicker";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { ImageUploadTile } from "@/components/parlour/onboarding/ImageUploadTile";
import { PresetImagePicker } from "@/components/parlour/onboarding/PresetImagePicker";
import { PRESET_BANNERS, PRESET_LOGOS } from "@/lib/salon-presets";
import { DAYS, TIMES } from "@/components/parlour/WorkingHoursEditor";

/**
 * WhatsApp contact field — "+92" is fixed (not typed), the input only takes
 * the 10-digit local number, extra keystrokes past 10 digits are dropped
 * instead of being appended, and a check mark appears the instant the
 * number reaches the valid length.
 */
function PhoneField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (fullValue: string) => void;
  error?: string;
}) {
  const digits = value.startsWith("+92") ? value.slice(3) : value.replace(/\D/g, "");
  const isValid = /^[0-9]{10}$/.test(digits);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    let raw = e.target.value.replace(/\D/g, "");
    // "+92" is already shown as a fixed prefix, so this field expects just
    // the 10-digit local number (e.g. "3001234567") — but Pakistani users
    // habitually type the leading 0 anyway (as in "0300-1234567", the
    // format everyone actually writes/reads their own number in). Without
    // stripping it, that 0 ate one of the 10 digit slots and pushed the
    // real last digit out, silently saving a garbled number that doesn't
    // belong to anyone.
    if (raw.startsWith("0")) raw = raw.slice(1);
    raw = raw.slice(0, 10);
    onChange(raw ? `+92${raw}` : "");
  }

  return (
    <div>
      <div
        className={cn(
          "mt-1.5 flex items-center gap-2 rounded-xl border border-input px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100",
          error && "border-red-300"
        )}
      >
        <span className="shrink-0 select-none rounded-lg bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600">
          +92
        </span>
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={digits}
          onChange={handleChange}
          maxLength={10}
          placeholder="3xx-xxxxxxx"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
        {digits.length > 0 && (
          isValid ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
          ) : (
            <span className="shrink-0 text-[10px] font-medium text-gray-400">{digits.length}/10</span>
          )
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

const PASSWORD_RULES: { label: string; test: (pw: string) => boolean }[] = [
  { label: "8+ characters", test: (pw) => pw.length >= 8 },
  { label: "Uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
  { label: "Lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { label: "Number", test: (pw) => /[0-9]/.test(pw) },
  { label: "Symbol", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

function passwordIssues(pw: string): string[] {
  return PASSWORD_RULES.filter((r) => !r.test(pw)).map((r) => r.label);
}

/** Live checklist shown under the password field so the requirement is never a surprise at submit. */
function PasswordChecklist({ password }: { password: string }) {
  if (!password) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <span
            key={rule.label}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors",
              ok ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-400"
            )}
          >
            {ok && <Check className="h-2.5 w-2.5" />}
            {rule.label}
          </span>
        );
      })}
    </div>
  );
}

/** Section header used across the field groups below. */
function SectionHeading({ icon: Icon, title, subtitle }: { icon: typeof Building2; title: string; subtitle: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div>
        <h2 className="text-sm font-bold text-gray-900">{title}</h2>
        <p className="text-xs text-gray-400">{subtitle}</p>
      </div>
    </div>
  );
}

/** A single time-of-day dropdown, reused for both the open and close time. */
function TimeSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const label = TIMES.find((t) => t.value === value)?.label ?? value;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-10 min-w-0 flex-1 gap-1.5 border-gray-200 bg-gray-50/60 text-sm font-medium text-gray-700 hover:border-brand-purple-300">
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <Clock className="h-3.5 w-3.5 shrink-0 text-brand-purple-400" />
          <span className="truncate">{label}</span>
        </span>
      </SelectTrigger>
      <SelectContent className="max-h-64">
        {TIMES.map((t) => (
          <SelectItem key={t.value} value={t.value}>
            {t.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const PORTFOLIO_SLOTS = 3;
interface PortfolioSlot { imageUrl: string; category: string }

/** Always returns a dense, well-formed array of PORTFOLIO_SLOTS slots. Filling
 * slots out of order (e.g. slot #3 before #1) via `next[idx] = …` on a shorter
 * array otherwise leaves real `undefined` holes once spread (`[...prev]`)
 * materializes them — which then crashes any `slots.filter(s => s.imageUrl)`. */
function padSlots(images: PortfolioSlot[]): PortfolioSlot[] {
  return Array.from({ length: PORTFOLIO_SLOTS }, (_, i) => images[i] ?? { imageUrl: "", category: "Hair Art" });
}

/** Reads a single time range + which days are "open" out of the stored
 * per-day working-hours array — the shape the backend still expects (see
 * buildPayloads below). New/blank stores default to the same "10 AM–8 PM,
 * closed Sundays" this always defaulted to. */
function deriveHoursDefaults(workingHours: { dayOfWeek: number; openTime: string; closeTime: string; isOffDay: boolean }[]) {
  const firstOpenDay = workingHours.find((h) => !h.isOffDay);
  return {
    openTime: firstOpenDay?.openTime ?? "10:00",
    closeTime: firstOpenDay?.closeTime ?? "20:00",
    workingDays: workingHours.length
      ? workingHours.filter((h) => !h.isOffDay).map((h) => h.dayOfWeek)
      : [1, 2, 3, 4, 5, 6],
  };
}

/** Expands the single time range + working-days list back into the 7-row
 * per-day shape the backend's /onboarding/step/3 has always taken. Its own
 * function (rather than inlined in buildPayloads below) so the autosave
 * effect can build just this piece without also needing every step1/step2
 * field to be populated yet. */
function buildStep3(data: Pick<OnboardingForm, "openTime" | "closeTime" | "workingDays" | "amenities" | "hasBackupGenerator" | "generatorType">) {
  return {
    workingHours: DAYS.map((_, dayOfWeek) => ({
      dayOfWeek,
      openTime: data.openTime,
      closeTime: data.closeTime,
      isOffDay: !data.workingDays.includes(dayOfWeek),
    })),
    amenities: data.amenities,
    hasBackupGenerator: data.hasBackupGenerator,
    generatorType: data.hasBackupGenerator ? data.generatorType : undefined,
  };
}

function buildPayloads(data: OnboardingForm) {
  return {
    step1: {
      name: data.name,
      area: data.area,
      ownerName: data.ownerName,
      address: data.address,
      whatsapp: data.whatsapp,
      contactEmail: data.contactEmail,
      lat: data.lat,
      lng: data.lng,
    },
    step2: {
      coverBannerUrl: data.coverBannerUrl,
      logoUrl: data.logoUrl,
      about: data.about,
      portfolioImages: data.portfolioImages.filter((p) => p.imageUrl),
      videoTourUrl: "",
    },
    step3: buildStep3(data),
  };
}

export default function BasicInfoPage() {
  const router = useRouter();
  const submit = useSubmitOnboarding();
  const hydrated = useHydration();
  const { isAuthenticated, setAuth } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);
  const {
    basicInfo, setBasicInfo, salonId,
    portfolioImages, setPortfolioImages,
    brandAssets, setBrandAssets,
    workingHours, amenities: savedAmenities, hasBackupGenerator, generatorType: savedGenerator, setWorkingDetails,
  } = useOnboardingStore();
  // Before hydration we don't yet know if there's a session, so default to
  // "anonymous" (the more common case for this page) to avoid a field flash.
  const isAnonymous = !hydrated || !isAuthenticated;

  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isDirty } } = useForm<OnboardingForm>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      ...basicInfo,
      coverBannerUrl: brandAssets.coverBannerUrl,
      logoUrl: brandAssets.logoUrl,
      about: brandAssets.about,
      portfolioImages: padSlots(portfolioImages.slice(0, PORTFOLIO_SLOTS)),
      ...deriveHoursDefaults(workingHours),
      amenities: savedAmenities,
      hasBackupGenerator,
      generatorType: savedGenerator,
    },
  });

  // Standardized location picker (GPS detect / area dropdown / custom entry +
  // live mini-map preview), mirroring the client signup flow.
  const [location, setLocation] = useState<LocationValue>(
    basicInfo.area ? { label: basicInfo.area, lat: basicInfo.lat, lng: basicInfo.lng } : { label: "" }
  );
  const [slots, setSlots] = useState<PortfolioSlot[]>(() => padSlots(portfolioImages.slice(0, PORTFOLIO_SLOTS)));

  // Account creation — only collected here for a brand-new owner.
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);

  const coverBannerUrl = watch("coverBannerUrl") ?? "";
  const logoUrl = watch("logoUrl") ?? "";
  const about = watch("about") ?? "";
  const openTime = watch("openTime");
  const closeTime = watch("closeTime");
  const workingDaysWatched = watch("workingDays") ?? [];

  // Restore any saved draft once the persisted store has rehydrated — and
  // again when the DB sync (OnboardingShell) fills fields on a fresh browser.
  // Never clobber what the user has already typed.
  useEffect(() => {
    if (!hydrated || isDirty) return;
    if (basicInfo.name || basicInfo.contactEmail || basicInfo.area) {
      const paddedSlots = padSlots(portfolioImages.slice(0, PORTFOLIO_SLOTS));
      reset({
        name: basicInfo.name,
        area: basicInfo.area,
        ownerName: basicInfo.ownerName,
        address: basicInfo.address,
        whatsapp: basicInfo.whatsapp,
        contactEmail: basicInfo.contactEmail,
        lat: basicInfo.lat,
        lng: basicInfo.lng,
        coverBannerUrl: brandAssets.coverBannerUrl,
        logoUrl: brandAssets.logoUrl,
        about: brandAssets.about,
        portfolioImages: paddedSlots,
        ...deriveHoursDefaults(workingHours),
        amenities: savedAmenities,
        hasBackupGenerator,
        generatorType: savedGenerator,
      });
      setSlots(paddedSlots);
      setLocation({ label: basicInfo.area, lat: basicInfo.lat, lng: basicInfo.lng });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isDirty, basicInfo, brandAssets, portfolioImages, workingHours, savedAmenities, hasBackupGenerator, savedGenerator]);

  // Brand-new owners land back here after the OTP round-trip (see onSubmit
  // below — account creation stops *short* of actually saving anything, so
  // no salon record exists yet at that point). Everything (business info,
  // portfolio, hours) was already filled in on this one page before that
  // redirect, so rather than making them fill it all out again, finish the
  // full submission automatically the moment they're back and authenticated
  // — this carries them straight to the "Application Under Review" screen.
  // Guarded on `!salonId`: a returning owner editing an *already-saved*
  // registration always has a salonId, so this never fires for them.
  const hadUnsavedDraft = Boolean(
    basicInfo.name || basicInfo.ownerName || basicInfo.area || basicInfo.contactEmail
  );
  const autoCompleting = hydrated && isAuthenticated && !salonId && hadUnsavedDraft;

  useEffect(() => {
    if (!autoCompleting || submit.isPending || submit.isError) return;
    const { openTime: ot, closeTime: ct, workingDays } = deriveHoursDefaults(workingHours);
    submit.mutate(
      buildPayloads({
        ...basicInfo,
        coverBannerUrl: brandAssets.coverBannerUrl,
        logoUrl: brandAssets.logoUrl,
        about: brandAssets.about,
        portfolioImages,
        openTime: ot,
        closeTime: ct,
        workingDays,
        amenities: savedAmenities,
        hasBackupGenerator,
        generatorType: savedGenerator,
      }),
      {
        onError: (err: any) => {
          pushToast({
            variant: "error",
            title: "Couldn't finish your registration",
            description: err?.response?.data?.message ?? "Please try again in a moment.",
          });
        },
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCompleting]);

  // "Save Progress" (top bar) → persist the live form into the persisted store.
  useEffect(() => {
    function handleSaveProgress() {
      const v = watch();
      setBasicInfo({
        name: v.name, area: v.area, ownerName: v.ownerName, address: v.address,
        whatsapp: v.whatsapp, contactEmail: v.contactEmail, lat: v.lat, lng: v.lng,
      });
      setPortfolioImages(slots.filter((s) => s.imageUrl));
      setBrandAssets({ coverBannerUrl: v.coverBannerUrl ?? "", logoUrl: v.logoUrl ?? "", videoTourUrl: "", about: v.about ?? "" });
      const { step3 } = buildPayloads(v);
      setWorkingDetails(step3);
      pushToast({
        variant: "success",
        title: "Progress saved",
        description: "You can safely continue later. Nothing is lost.",
      });
    }
    window.addEventListener("pg:save-progress", handleSaveProgress);
    return () => window.removeEventListener("pg:save-progress", handleSaveProgress);
  }, [watch, slots, setBasicInfo, setPortfolioImages, setBrandAssets, setWorkingDetails, pushToast]);

  // Auto-save — mirrors "Save Progress" above but fires on its own, debounced
  // 900ms after the user stops typing, into the persisted (localStorage)
  // store. A field only saving on an explicit click means real, typed-in
  // progress is silently gone if the tab closes (or connectivity drops)
  // before that click.
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const subscription = watch((values) => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = setTimeout(() => {
        setBasicInfo({
          name: values.name ?? "", area: values.area ?? "", ownerName: values.ownerName ?? "",
          address: values.address ?? "", whatsapp: values.whatsapp ?? "", contactEmail: values.contactEmail ?? "",
          lat: values.lat, lng: values.lng,
        });
        setBrandAssets({
          coverBannerUrl: values.coverBannerUrl ?? "", logoUrl: values.logoUrl ?? "", about: values.about ?? "",
        });
        if (values.openTime && values.closeTime && values.workingDays && values.amenities && typeof values.hasBackupGenerator === "boolean") {
          setWorkingDetails(
            buildStep3({
              openTime: values.openTime,
              closeTime: values.closeTime,
              workingDays: values.workingDays,
              amenities: values.amenities,
              hasBackupGenerator: values.hasBackupGenerator,
              generatorType: values.generatorType,
            })
          );
        }
      }, 900);
    });
    return () => {
      subscription.unsubscribe();
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [hydrated, watch, setBasicInfo, setBrandAssets, setWorkingDetails]);

  function handleLocationChange(value: LocationValue) {
    setLocation(value);
    setValue("area", value.label, { shouldValidate: true });
    // Carried through to submit as data.lat/data.lng — this is what actually
    // drives the "Location" pin on the public salon page.
    setValue("lat", value.lat);
    setValue("lng", value.lng);
  }

  // Note: setPortfolioImages (a different store's setter) is called as a
  // sibling statement here, never from inside a setSlots() updater — calling
  // it from within React's state-update computation triggers "Cannot update
  // a component while rendering a different component" since it synchronously
  // notifies this component's own useOnboardingStore() subscription.
  function updateSlot(idx: number, patch: Partial<PortfolioSlot>) {
    const current = slots[idx] ?? { imageUrl: "", category: "Hair Art" };
    const next = [...slots];
    next[idx] = { ...current, ...patch };
    setSlots(next);
    setPortfolioImages(next.filter((s) => s.imageUrl));
    setValue("portfolioImages", next, { shouldDirty: true, shouldValidate: true });
  }

  function removeSlot(idx: number) {
    const next = [...slots];
    next[idx] = { imageUrl: "", category: "Hair Art" };
    setSlots(next);
    setPortfolioImages(next.filter((s) => s.imageUrl));
    setValue("portfolioImages", next, { shouldDirty: true, shouldValidate: true });
  }

  function toggleWorkingDay(day: number) {
    const next = workingDaysWatched.includes(day)
      ? workingDaysWatched.filter((d) => d !== day)
      : [...workingDaysWatched, day].sort((a, b) => a - b);
    setValue("workingDays", next, { shouldValidate: true, shouldDirty: true });
  }

  async function onSubmit(data: OnboardingForm) {
    const payloads = buildPayloads(data);

    if (isAnonymous) {
      const issues = passwordIssues(password);
      if (issues.length) {
        pushToast({
          variant: "error",
          title: "Password too weak",
          description: `Your password still needs: ${issues.join(", ")}.`,
        });
        return;
      }

      setCreatingAccount(true);
      try {
        const { data: authData } = await authApi.register({
          name: data.ownerName,
          email: data.contactEmail,
          phone: data.whatsapp,
          area: data.area,
          password,
          role: "SALON_OWNER",
        });

        // Email verification is required before the account can log in.
        // Everything on this page is already filled in — persist all of it so
        // it survives the OTP round-trip, then the auto-complete effect above
        // submits the whole registration the moment they're back.
        if (authData.requiresVerification) {
          // This browser's onboarding draft lives in localStorage and outlives
          // the session, which is only sessionStorage. If it was left behind
          // by a *different* email's earlier, unfinished registration, it
          // must not leak into this brand-new signup — wipe it before writing
          // the new email in.
          const draftEmail = useOnboardingStore.getState().basicInfo.contactEmail.trim().toLowerCase();
          if (draftEmail && draftEmail !== data.contactEmail.trim().toLowerCase()) {
            useOnboardingStore.getState().reset();
          }
          setBasicInfo({
            name: data.name, area: data.area, ownerName: data.ownerName, address: data.address,
            whatsapp: data.whatsapp, contactEmail: data.contactEmail, lat: data.lat, lng: data.lng,
          });
          setPortfolioImages(payloads.step2.portfolioImages);
          setBrandAssets({
            coverBannerUrl: data.coverBannerUrl ?? "", logoUrl: data.logoUrl ?? "",
            videoTourUrl: "", about: data.about ?? "",
          });
          setWorkingDetails(payloads.step3);
          setCreatingAccount(false);
          const next = "/parlour/onboarding/basic-info";
          router.push(`/verify-email?email=${encodeURIComponent(data.contactEmail)}&next=${encodeURIComponent(next)}`);
          return;
        }

        setAuth(authData.user);
      } catch (err: any) {
        pushToast({
          variant: "error",
          title: "Couldn't create account",
          description: err?.response?.data?.message ?? "Please check your details and try again.",
        });
        setCreatingAccount(false);
        return;
      }
      setCreatingAccount(false);
    }

    submit.mutate(payloads, {
      onError: (err: any) => {
        pushToast({
          variant: "error",
          title: "Couldn't submit your registration",
          description: err?.response?.data?.message ?? "Please try again in a moment.",
        });
      },
    });
  }

  function onInvalid(errs: FieldErrors<OnboardingForm>) {
    const messages = Object.values(errs)
      .map((e) => e?.message)
      .filter(Boolean) as string[];
    if (messages.length) {
      pushToast({
        variant: "error",
        title: "Please fix the following",
        description: messages.slice(0, 3).join(" • "),
      });
    }
  }

  const submitting = creatingAccount || submit.isPending;
  const filledCount = slots.filter((s) => s.imageUrl).length;

  // While the auto-completion above is in flight, skip rendering the form
  // entirely — the owner already filled it out once; showing it again here
  // (even briefly) would look like their answers got lost. Falls through to
  // the real form if it ends up failing (submit.isError), so they still have
  // a way to finish manually.
  if (autoCompleting && !submit.isError) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" label="Finishing your registration…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      {/* Intro banner */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 px-5 py-6 sm:px-8 sm:py-7">
        <h1 className="text-2xl font-extrabold text-white">Tell Us About Your Salon</h1>
        <p className="mt-1 max-w-lg text-sm text-white/75">
          {isAnonymous
            ? "Create your Findparlour account and register your salon — everything in one page."
            : "This information appears on your public profile and helps clients find and trust you."}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
        {submit.isError && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
            Failed to save. Please try again.
          </div>
        )}

        {/* Business Identity */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
          <SectionHeading icon={Building2} title="Business Identity" subtitle="How clients will identify your salon" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <Label>Registered Salon/Business Name</Label>
              <Input {...register("name")} autoComplete="organization" placeholder="Zara Signature Salon" className="mt-1.5" />
              {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
            </div>
            <div>
              <Label>Business Owner Full Name</Label>
              <Input {...register("ownerName")} autoComplete="name" placeholder="e.g. Ayesha Khan" className="mt-1.5" />
              <p className="mt-1 text-xs text-gray-400">Full legal name of the salon owner.</p>
              {errors.ownerName && <p className="mt-1 text-xs text-red-500">{errors.ownerName.message}</p>}
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
          <SectionHeading icon={MapPin} title="Physical Location" subtitle="Where clients will find and visit you" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <Label>Area Selector</Label>
              <div className="mt-1.5">
                <LocationPicker value={location} onChange={handleLocationChange} placeholder="Select your area or add a custom location" />
              </div>
              {errors.area && <p className="mt-1 text-xs text-red-500">{errors.area.message}</p>}
            </div>

            <div>
              <Label>Physical Street Address</Label>
              <textarea
                {...register("address")}
                autoComplete="street-address"
                rows={6}
                placeholder="e.g. Plot 12C, Lane 4, Zamzama Commercial Area..."
                className="mt-1.5 w-full resize-none rounded-xl border border-input bg-white px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
              {errors.address && <p className="mt-1 text-xs text-red-500">{errors.address.message}</p>}
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
          <SectionHeading icon={Phone} title="Contact Details" subtitle="How Findparlour and clients can reach you" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <Label>Active Business WhatsApp Contact</Label>
              <PhoneField
                value={watch("whatsapp") ?? ""}
                onChange={(v) => setValue("whatsapp", v, { shouldValidate: true })}
                error={errors.whatsapp?.message}
              />
              <p className="mt-1 text-xs text-gray-400">A real verification code will be sent to this number via WhatsApp.</p>
            </div>
            <div>
              <Label>Primary Contact Email Address</Label>
              {/* type="text", not "email" — see the note on the password field
                  below for why native browser validation is avoided here. */}
              <Input {...register("contactEmail")} type="text" inputMode="email" autoComplete="off" placeholder="salon.owner@example.com" className="mt-1.5" />
              {errors.contactEmail && <p className="mt-1 text-xs text-red-500">{errors.contactEmail.message}</p>}
            </div>
          </div>
        </div>

        {/* Account — only for a brand-new, not-yet-registered owner. This
            input deliberately carries no `required`/`minLength` — those are
            native HTML constraints that fire on submit *before* React ever
            sees the event, short-circuiting react-hook-form's handleSubmit
            (and therefore every other field's zod validation) behind an
            unstyled browser tooltip. onSubmit above already checks
            password strength, surfaced the same way as every other field
            here — adding a native constraint on top just breaks that
            consistency. */}
        {isAnonymous && (
          <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
            <SectionHeading icon={KeyRound} title="Create Your Login" subtitle="You'll use this to sign in and manage your salon" />
            <div className="max-w-sm">
              <Label>Password</Label>
              <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-input px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                <input
                  type={showPassword ? "text" : "password"}
                  name="new-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="shrink-0 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <PasswordChecklist password={password} />
            </div>
          </div>
        )}

        {/* About Your Salon — optional; left blank, the "About the Salon"
            section simply won't appear on the public page. */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <FileText className="h-[18px] w-[18px]" />
              </span>
              <h2 className="font-bold text-gray-900">About Your Salon</h2>
            </div>
            <span className="text-xs text-gray-400">{about.length} / 600</span>
          </div>
          <textarea
            {...register("about")}
            maxLength={600}
            rows={4}
            placeholder="Tell clients what makes your salon special: your specialties, experience, and what to expect…"
            className="w-full resize-none rounded-xl border border-input bg-white px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
          />
          {errors.about && <p className="mt-1 text-xs text-red-500">{errors.about.message}</p>}
          <p className="mt-2 text-xs text-gray-400">
            Optional. Shown as &quot;About the Salon&quot; on your public profile. Leave it
            blank and that section won&apos;t appear at all.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Brand Assets */}
          <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-4 shadow-sm sm:p-6 lg:col-span-2">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <Images className="h-[18px] w-[18px]" />
              </span>
              <h2 className="font-bold text-gray-900">Brand Assets</h2>
            </div>

            <p className="mb-2 text-sm font-medium text-gray-700">Cover Banner</p>
            <p className="mb-2.5 text-xs text-gray-400">Pick one — tap to select.</p>
            <PresetImagePicker
              images={PRESET_BANNERS}
              aspect="banner"
              value={coverBannerUrl}
              onChange={(url) => setValue("coverBannerUrl", url, { shouldValidate: true, shouldDirty: true })}
            />

            <p className="mb-2 mt-5 flex items-center gap-1.5 text-sm font-medium text-gray-700">
              <UserRound className="h-3.5 w-3.5 text-brand-purple-500" /> Logo
            </p>
            <p className="mb-2.5 text-xs text-gray-400">Appears in search results and your salon page.</p>
            <PresetImagePicker
              images={PRESET_LOGOS}
              aspect="circle"
              value={logoUrl}
              onChange={(url) => setValue("logoUrl", url, { shouldValidate: true, shouldDirty: true })}
            />
          </div>

          {/* Portfolio */}
          <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-4 shadow-sm sm:p-6 lg:col-span-3">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                  <Images className="h-[18px] w-[18px]" />
                </span>
                <h2 className="font-bold text-gray-900">Work Portfolio Gallery</h2>
              </div>
              <span className="rounded-full bg-brand-purple-50 px-2.5 py-1 text-xs font-semibold text-brand-purple-600">
                {filledCount} / {PORTFOLIO_SLOTS} Slots Used
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {Array.from({ length: PORTFOLIO_SLOTS }).map((_, idx) => {
                const slot = slots[idx];
                return (
                  <ImageUploadTile
                    key={idx}
                    label="Add Photo"
                    aspect="square"
                    value={slot?.imageUrl}
                    onChange={(url) => updateSlot(idx, { imageUrl: url })}
                    onRemove={() => removeSlot(idx)}
                  />
                );
              })}
            </div>
            {errors.portfolioImages && <p className="mt-2 text-xs text-red-500">{errors.portfolioImages.message}</p>}

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-pink-50 px-4 py-3 text-xs text-pink-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              A vibrant portfolio increases booking rates by 60%. Upload high-fidelity images of your
              best haircuts, makeup sessions, or nail designs to build trust.
            </div>
          </div>
        </div>

        {/* Working Hours */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
          <SectionHeading icon={Clock} title="Working Hours" subtitle="One schedule, applied to every day you're open" />

          <p className="mb-2 text-sm font-medium text-gray-700">Open on</p>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day, idx) => {
              const active = workingDaysWatched.includes(idx);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleWorkingDay(idx)}
                  aria-pressed={active}
                  title={day}
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold uppercase transition-colors",
                    active
                      ? "bg-brand-purple-600 text-white shadow-sm"
                      : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                  )}
                >
                  {day.slice(0, 3)}
                </button>
              );
            })}
          </div>
          {errors.workingDays && <p className="mt-2 text-xs text-red-500">{errors.workingDays.message}</p>}

          <p className="mb-2 mt-5 text-sm font-medium text-gray-700">Hours on those days</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <TimeSelect value={openTime} onChange={(v) => setValue("openTime", v, { shouldDirty: true })} />
            <span className="shrink-0 self-center text-xs font-medium text-gray-400 sm:text-sm">to</span>
            <TimeSelect value={closeTime} onChange={(v) => setValue("closeTime", v, { shouldDirty: true })} />
          </div>
          <p className="mt-2 text-xs text-gray-400">Any day left unchecked above is saved as closed all day.</p>
        </div>

        <div className="flex flex-col items-center gap-3 border-t pt-6">
          <Button type="submit" variant="magenta" size="lg" disabled={submitting} className="w-full gap-2 sm:w-auto">
            {submitting ? (
              creatingAccount ? "Creating your account…" : "Submitting…"
            ) : (
              <>
                <span className="sm:hidden">Submit & Launch</span>
                <span className="hidden sm:inline">Submit Application & Launch Portal</span>
              </>
            )}
            {submitting ? <ArrowRight className="h-4 w-4" /> : <Rocket className="h-4 w-4" />}
          </Button>
          <p className="flex items-center justify-center gap-1 text-xs text-gray-400">
            <ShieldCheck className="h-3 w-3" /> Your account is subject to visual vetting within 24 operational hours.
          </p>
        </div>
      </form>
    </div>
  );
}
