"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, ArrowLeft, Building2, MapPin, Phone, KeyRound, Eye, EyeOff, CheckCircle2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { basicInfoSchema, type BasicInfoForm } from "@/lib/validators/onboarding";
import { useOnboardingStep1 } from "@/hooks/useOnboardingWizard";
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
    // belong to anyone — which is exactly why WhatsApp OTP delivery was
    // failing with "The provided JID does not exist on WhatsApp" specifically
    // for salon-owner signups (the client register form uses a plain
    // free-text input instead, so it never hit this).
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

export default function BasicInfoPage() {
  const router = useRouter();
  const { basicInfo, setBasicInfo, salonId } = useOnboardingStore();
  const step1 = useOnboardingStep1();
  const hydrated = useHydration();
  const { isAuthenticated, setAuth } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);
  // Before hydration we don't yet know if there's a session, so default to
  // "anonymous" (the more common case for this page) to avoid a field flash.
  const isAnonymous = !hydrated || !isAuthenticated;

  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isDirty } } = useForm<BasicInfoForm>({
    resolver: zodResolver(basicInfoSchema),
    defaultValues: basicInfo,
  });

  // Standardized location picker (GPS detect / area dropdown / custom entry +
  // live mini-map preview), mirroring the client signup flow.
  const [location, setLocation] = useState<LocationValue>(
    basicInfo.area ? { label: basicInfo.area, lat: basicInfo.lat, lng: basicInfo.lng } : { label: "" }
  );

  // Account creation — only collected here, on Step 1, for a brand-new owner.
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);

  // Restore any saved draft once the persisted store has rehydrated — and
  // again when the DB sync (OnboardingShell) fills fields on a fresh browser.
  // Never clobber what the user has already typed.
  useEffect(() => {
    if (!hydrated || isDirty) return;
    if (basicInfo.name || basicInfo.contactEmail || basicInfo.area) {
      reset({
        name: basicInfo.name,
        area: basicInfo.area,
        ownerName: basicInfo.ownerName,
        address: basicInfo.address,
        whatsapp: basicInfo.whatsapp,
        contactEmail: basicInfo.contactEmail,
        lat: basicInfo.lat,
        lng: basicInfo.lng,
      });
      setLocation({ label: basicInfo.area, lat: basicInfo.lat, lng: basicInfo.lng });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isDirty, basicInfo]);

  // Brand-new owners land back here after the OTP round-trip (see onSubmit
  // below — account creation stops *short* of actually saving Step 1, so the
  // salon record doesn't exist yet at that point). Rather than making them
  // re-fill and resubmit a form they already completed, finish that save
  // automatically the moment they're back and authenticated — step1's own
  // onSuccess then carries them straight on to Portfolio & Media Gallery.
  // Guarded on `!salonId`: a returning owner editing an *already-saved*
  // Step 1 always has a salonId, so this never fires for them.
  const hadUnsavedDraft = Boolean(
    basicInfo.name || basicInfo.ownerName || basicInfo.area || basicInfo.contactEmail
  );
  const autoCompletingStep1 = hydrated && isAuthenticated && !salonId && hadUnsavedDraft;

  useEffect(() => {
    if (!autoCompletingStep1 || step1.isPending || step1.isError) return;
    step1.mutate(basicInfo, {
      onError: (err: any) => {
        pushToast({
          variant: "error",
          title: "Couldn't save your salon details",
          description: err?.response?.data?.message ?? "Please try again in a moment.",
        });
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCompletingStep1]);

  // "Save Progress" (top bar) → persist the live form into the persisted store.
  useEffect(() => {
    function handleSaveProgress() {
      const v = watch();
      setBasicInfo({
        name: v.name,
        area: v.area,
        ownerName: v.ownerName,
        address: v.address,
        whatsapp: v.whatsapp,
        contactEmail: v.contactEmail,
        lat: v.lat,
        lng: v.lng,
      });
      pushToast({
        variant: "success",
        title: "Progress saved",
        description: "You can safely continue later. Nothing is lost.",
      });
    }
    window.addEventListener("pg:save-progress", handleSaveProgress);
    return () => window.removeEventListener("pg:save-progress", handleSaveProgress);
  }, [watch, setBasicInfo, pushToast]);

  // Auto-save — mirrors "Save Progress" above but fires on its own, debounced
  // 900ms after the user stops typing, into the persisted (localStorage)
  // store. Previously a field was only saved on an explicit click; closing
  // the tab (or losing connectivity) before that click meant real, typed-in
  // progress was silently gone. No toast here — it should be invisible.
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const subscription = watch((values) => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = setTimeout(() => {
        setBasicInfo({
          name: values.name ?? "",
          area: values.area ?? "",
          ownerName: values.ownerName ?? "",
          address: values.address ?? "",
          whatsapp: values.whatsapp ?? "",
          contactEmail: values.contactEmail ?? "",
          lat: values.lat,
          lng: values.lng,
        });
      }, 900);
    });
    return () => {
      subscription.unsubscribe();
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [hydrated, watch, setBasicInfo]);

  function handleLocationChange(value: LocationValue) {
    setLocation(value);
    setValue("area", value.label, { shouldValidate: true });
    // Carried through to submit as data.lat/data.lng — this is what actually
    // drives the "Location" pin on the public salon page (previously picked
    // here and then silently dropped, never reaching the backend).
    setValue("lat", value.lat);
    setValue("lng", value.lng);
  }

  async function onSubmit(data: BasicInfoForm) {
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
      if (password !== confirmPassword) {
        pushToast({ variant: "error", title: "Passwords do not match", description: "Please re-enter the same password in both fields." });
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

        // Email verification is required before the account can log in. Persist
        // the wizard form so it survives the OTP round-trip, then redirect.
        if (authData.requiresVerification) {
          // This browser's onboarding draft (portfolio images, banner, logo,
          // salonId) lives in localStorage and outlives the session, which is
          // only sessionStorage. If it was left behind by a *different*
          // email's earlier, unfinished registration, it must not leak into
          // this brand-new signup — wipe it before writing the new email in.
          const draftEmail = useOnboardingStore.getState().basicInfo.contactEmail.trim().toLowerCase();
          if (draftEmail && draftEmail !== data.contactEmail.trim().toLowerCase()) {
            useOnboardingStore.getState().reset();
          }
          setBasicInfo({
            name: data.name,
            area: data.area,
            ownerName: data.ownerName,
            address: data.address,
            whatsapp: data.whatsapp,
            contactEmail: data.contactEmail,
            lat: data.lat,
            lng: data.lng,
          });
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

    step1.mutate(data, {
      onError: (err: any) => {
        pushToast({
          variant: "error",
          title: "Couldn't save your salon details",
          description:
            err?.response?.data?.message ?? "Please try again in a moment.",
        });
      },
    });
  }

  function onInvalid(errs: FieldErrors<BasicInfoForm>) {
    const messages = Object.values(errs)
      .map((e) => e?.message)
      .filter(Boolean) as string[];
    // Surface every exact validation error as a clear toast.
    if (messages.length) {
      pushToast({
        variant: "error",
        title: "Please fix the following",
        description: messages.slice(0, 3).join(" • "),
      });
    }
  }

  const submitting = creatingAccount || step1.isPending;

  // While the auto-completion above is in flight, skip rendering the form
  // entirely — the owner already filled it out once; showing it again here
  // (even briefly) would look like their answers got lost. Falls through to
  // the real form if the auto-save ends up failing (step1.isError), so they
  // still have a way to finish manually.
  if (autoCompletingStep1 && !step1.isError) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner size="lg" label="Finishing your signup…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      {/* Intro banner */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 px-8 py-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
          Step 1 of 3
        </span>
        <div className="mt-3 flex items-center gap-3">
          <Link
            href="/login"
            aria-label="Back to login"
            title="Back to login"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/15"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-2xl font-extrabold text-white">
            {isAnonymous ? "Register Your Parlour" : "Tell Us About Your Salon"}
          </h1>
        </div>
        <p className="mt-1 max-w-lg text-sm text-white/75">
          {isAnonymous
            ? "Create your Findparlour account and tell us about your salon, both in one step."
            : "This information appears on your public profile and helps clients find and trust you."}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
        {step1.isError && (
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
              {/* type="text", not "email" — type="email" makes the browser
                  run its own native format check on submit, which (like the
                  password `required` above) fires before React and blocks
                  handleSubmit entirely, so the zod-driven inline error two
                  lines down never gets a chance to render. inputMode still
                  gives mobile browsers the @ -optimized keyboard without
                  opting into native validation. */}
              <Input {...register("contactEmail")} type="text" inputMode="email" autoComplete="off" placeholder="salon.owner@example.com" className="mt-1.5" />
              {errors.contactEmail && <p className="mt-1 text-xs text-red-500">{errors.contactEmail.message}</p>}
            </div>
          </div>
        </div>

        {/* Account — only for a brand-new, not-yet-registered owner. These two
            inputs deliberately carry no `required`/`minLength` — those are
            native HTML constraints that fire on submit *before* React ever
            sees the event, short-circuiting react-hook-form's handleSubmit
            (and therefore every other field's zod validation) behind an
            unstyled browser tooltip stuck on whichever of these two is
            empty. onSubmit below already checks password.length < 8 and the
            confirm-match, surfaced the same way as every other field here —
            adding native constraints on top just breaks that consistency. */}
        {isAnonymous && (
          <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
            <SectionHeading icon={KeyRound} title="Create Your Login" subtitle="You'll use this to sign in and manage your salon" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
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
              <div>
                <Label>Confirm Password</Label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-input px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="confirm-password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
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
                {confirmPassword && password !== confirmPassword && (
                  <p className="mt-1 text-xs text-red-500">Passwords do not match.</p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button type="submit" variant="magenta" size="lg" disabled={submitting} className="gap-2">
            {submitting ? (creatingAccount ? "Creating your account…" : "Saving…") : "Continue to Portfolio"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
