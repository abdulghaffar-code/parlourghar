"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LocateFixed, Building2, MapPin, Phone, Sparkles, KeyRound, Eye, EyeOff } from "lucide-react";
import { basicInfoSchema, type BasicInfoForm } from "@/lib/validators/onboarding";
import { useOnboardingStep1 } from "@/hooks/useOnboardingWizard";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useAuthStore } from "@/store/authStore";
import { useHydration } from "@/hooks/useHydration";
import { authApi } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const KARACHI_AREAS = [
  "Clifton", "DHA Phase 1-4", "DHA Phase 5-6", "Gulshan-e-Iqbal", "Gulistan-e-Jauhar",
  "North Nazimabad", "Federal B Area", "Nazimabad", "Saddar", "PECHS", "Bahadurabad",
  "Malir", "Korangi", "Landhi", "North Karachi",
];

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
  const { basicInfo } = useOnboardingStore();
  const step1 = useOnboardingStep1();
  const hydrated = useHydration();
  const { isAuthenticated, setAuth } = useAuthStore();
  // Before hydration we don't yet know if there's a session, so default to
  // "anonymous" (the more common case for this page) to avoid a field flash.
  const isAnonymous = !hydrated || !isAuthenticated;

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<BasicInfoForm>({
    resolver: zodResolver(basicInfoSchema),
    defaultValues: basicInfo,
  });

  // Location input mode: pick from list / type custom / auto-detect
  const [locMode, setLocMode] = useState<"select" | "custom">("select");
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  const area = watch("area") ?? "";

  // Account creation — only collected here, on Step 1, for a brand-new owner.
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [creatingAccount, setCreatingAccount] = useState(false);

  function detectCurrentLocation() {
    if (!navigator.geolocation) {
      setLocError("Location isn't supported on this browser.");
      return;
    }
    setLocating(true);
    setLocError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setValue("area", `Current Location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`, { shouldValidate: true });
        setLocMode("select");
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocError("Couldn't access your location. Please allow access.");
      }
    );
  }

  async function onSubmit(data: BasicInfoForm) {
    setAccountError("");

    if (isAnonymous) {
      if (password.length < 8) {
        setAccountError("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setAccountError("Passwords do not match.");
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
        setAuth(authData.user, authData.tokens.accessToken, authData.tokens.refreshToken);
      } catch (err: any) {
        setAccountError(err?.response?.data?.message ?? "Could not create your account. Please try again.");
        setCreatingAccount(false);
        return;
      }
      setCreatingAccount(false);
    }

    step1.mutate(data);
  }

  const submitting = creatingAccount || step1.isPending;

  return (
    <div className="mx-auto max-w-4xl">
      {/* Intro banner */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 px-8 py-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
          <Sparkles className="h-3 w-3" /> Step 1 of 4
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-white">
          {isAnonymous ? "Register Your Parlour" : "Tell Us About Your Salon"}
        </h1>
        <p className="mt-1 max-w-lg text-sm text-white/75">
          {isAnonymous
            ? "Create your ParlourGhar account and tell us about your salon — both in one step."
            : "This information appears on your public profile and helps clients find and trust you."}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {(step1.isError || accountError) && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
            {accountError || "Failed to save. Please try again."}
          </div>
        )}

        {/* Business Identity */}
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <SectionHeading icon={Building2} title="Business Identity" subtitle="How clients will identify your salon" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <Label>Registered Salon/Business Name</Label>
              <Input {...register("name")} placeholder="Zara Signature Salon" className="mt-1.5" />
              {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>}
            </div>
            <div>
              <Label>Business Owner Full Name</Label>
              <Input {...register("ownerName")} placeholder="Enter name as per CNIC" className="mt-1.5" />
              <p className="mt-1 text-xs text-gray-400">Must match government-issued identification.</p>
              {errors.ownerName && <p className="mt-1 text-xs text-red-500">{errors.ownerName.message}</p>}
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <SectionHeading icon={MapPin} title="Location" subtitle="Where clients will find and visit you" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <Label>Area Selector (Karachi Region)</Label>
                <button
                  type="button"
                  onClick={detectCurrentLocation}
                  disabled={locating}
                  aria-label="Use my current location"
                  title="Use my current location"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-brand-purple-600 transition-colors hover:bg-brand-purple-50 disabled:opacity-60"
                >
                  <LocateFixed className={cn("h-4 w-4", locating && "animate-pulse")} />
                </button>
              </div>

              {/* Keep RHF registered but hidden; the controls below drive its value */}
              <input type="hidden" {...register("area")} />

              {locMode === "custom" ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    value={area}
                    onChange={(e) => setValue("area", e.target.value, { shouldValidate: true })}
                    placeholder="Type your area or address"
                    autoFocus
                    className="flex h-10 w-full min-w-0 flex-1 rounded-xl border border-input bg-white px-4 py-2 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
                  />
                  <button
                    type="button"
                    onClick={() => setLocMode("select")}
                    className="shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50"
                  >
                    List
                  </button>
                </div>
              ) : (
                <select
                  value={KARACHI_AREAS.includes(area) ? area : ""}
                  onChange={(e) => {
                    if (e.target.value === "__custom__") {
                      setValue("area", "", { shouldValidate: false });
                      setLocMode("custom");
                    } else {
                      setValue("area", e.target.value, { shouldValidate: true });
                    }
                  }}
                  className="mt-1.5 flex h-10 w-full rounded-xl border border-input bg-white px-4 py-2 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
                >
                  <option value="">
                    {area && !KARACHI_AREAS.includes(area) ? area : "Select Area"}
                  </option>
                  <option value="__custom__">✏️ Enter a custom location…</option>
                  {KARACHI_AREAS.map((a) => <option key={a}>{a}</option>)}
                </select>
              )}

              {locError && <p className="mt-1 text-xs text-red-500">{locError}</p>}
              {errors.area && <p className="mt-1 text-xs text-red-500">{errors.area.message}</p>}
            </div>

            <div>
              <Label>Physical Street Address</Label>
              <textarea
                {...register("address")}
                rows={3}
                placeholder="e.g. Plot 12C, Lane 4, Zamzama Commercial Area..."
                className="mt-1.5 w-full resize-none rounded-xl border border-input bg-white px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
              {errors.address && <p className="mt-1 text-xs text-red-500">{errors.address.message}</p>}
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <SectionHeading icon={Phone} title="Contact Details" subtitle="How ParlourGhar and clients can reach you" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <Label>Active Business WhatsApp Contact</Label>
              <Input {...register("whatsapp")} placeholder="+92 3xx-xxxxxxx" className="mt-1.5" />
              {errors.whatsapp && <p className="mt-1 text-xs text-red-500">{errors.whatsapp.message}</p>}
            </div>
            <div>
              <Label>Primary Contact Email Address</Label>
              <Input {...register("contactEmail")} type="email" placeholder="salon.owner@example.com" className="mt-1.5" />
              {errors.contactEmail && <p className="mt-1 text-xs text-red-500">{errors.contactEmail.message}</p>}
            </div>
          </div>
        </div>

        {/* Account — only for a brand-new, not-yet-registered owner */}
        {isAnonymous && (
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <SectionHeading icon={KeyRound} title="Create Your Login" subtitle="You'll use this to sign in and manage your salon" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <Label>Password</Label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-input px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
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
                <p className="mt-1 text-xs text-gray-400">At least 8 characters.</p>
              </div>
              <div>
                <Label>Confirm Password</Label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-input px-3 py-2 focus-within:border-brand-purple-400 focus-within:ring-2 focus-within:ring-brand-purple-100">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button type="submit" variant="magenta" size="lg" disabled={submitting} className="gap-2">
            {submitting ? (creatingAccount ? "Creating your account…" : "Saving…") : "Continue to Verification"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
