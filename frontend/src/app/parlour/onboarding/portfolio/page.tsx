"use client";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Images, Info, ArrowLeft, ArrowRight, UserRound, FileText } from "lucide-react";
import { portfolioSchema, type PortfolioForm } from "@/lib/validators/onboarding";
import { useOnboardingStep2 } from "@/hooks/useOnboardingWizard";
import { useOnboardingStore } from "@/store/onboardingStore";
import { useHydration } from "@/hooks/useHydration";
import { useToastStore } from "@/store/toastStore";
import { ImageUploadTile } from "@/components/parlour/onboarding/ImageUploadTile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";


interface PortfolioSlot { imageUrl: string; category: string }

const ABOUT_MAX = 600;

/** Always returns a dense 6-length array of well-formed slots. Filling slots
 * out of order (e.g. slot #4 before #1) via `next[idx] = …` on a shorter
 * array otherwise leaves real `undefined` holes once spread (`[...prev]`)
 * materializes them — which then crashes any `slots.filter(s => s.imageUrl)`. */
function padSlots(images: PortfolioSlot[]): PortfolioSlot[] {
  return Array.from({ length: 6 }, (_, i) => images[i] ?? { imageUrl: "", category: "Hair Art" });
}

export default function PortfolioPage() {
  const router = useRouter();
  const step2 = useOnboardingStep2();
  const hydrated = useHydration();
  const pushToast = useToastStore((s) => s.push);
  const { portfolioImages, setPortfolioImages, brandAssets, setBrandAssets } = useOnboardingStore();
  const [slots, setSlots] = useState<PortfolioSlot[]>(() => padSlots(portfolioImages.slice(0, 6)));

  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isDirty } } = useForm<PortfolioForm>({
    resolver: zodResolver(portfolioSchema),
    defaultValues: {
      portfolioImages: slots,
      coverBannerUrl: brandAssets.coverBannerUrl,
      logoUrl: brandAssets.logoUrl,
      about: brandAssets.about,
    },
  });

  const coverBannerUrl = watch("coverBannerUrl") ?? "";
  const logoUrl = watch("logoUrl") ?? "";
  const about = watch("about") ?? "";

  // Restore the saved draft once the persisted store rehydrates — and again
  // when the DB sync (OnboardingShell) fills data on a fresh browser. Never
  // clobber what the user has already changed.
  useEffect(() => {
    if (!hydrated || isDirty) return;
    if (portfolioImages.length || brandAssets.coverBannerUrl || brandAssets.logoUrl || brandAssets.videoTourUrl || brandAssets.about) {
      setSlots(padSlots(portfolioImages.slice(0, 6)));
      reset({
        portfolioImages: portfolioImages.slice(0, 6),
        coverBannerUrl: brandAssets.coverBannerUrl,
        logoUrl: brandAssets.logoUrl,
        about: brandAssets.about,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isDirty, portfolioImages, brandAssets]);

  // "Save Progress" (top bar) → persist the live portfolio into the store.
  useEffect(() => {
    function handleSaveProgress() {
      const images = slots.filter((s) => s.imageUrl);
      setPortfolioImages(images);
      setBrandAssets({
        coverBannerUrl: watch("coverBannerUrl") ?? "",
        logoUrl: watch("logoUrl") ?? "",
        videoTourUrl: "",
        about: watch("about") ?? "",
      });
      pushToast({
        variant: "success",
        title: "Progress saved",
        description: "You can safely continue later. Nothing is lost.",
      });
    }
    window.addEventListener("pg:save-progress", handleSaveProgress);
    return () => window.removeEventListener("pg:save-progress", handleSaveProgress);
  }, [slots, setPortfolioImages, setBrandAssets, watch, pushToast]);

  // Auto-save the text/banner/logo fields, debounced 900ms after typing
  // stops — image slots already persist immediately on every upload via
  // updateSlot/removeSlot below, but "About", banner, and logo previously
  // only made it into the (localStorage-backed) store on an explicit "Save
  // Progress" click, so unsaved edits there were lost if the tab just closed.
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const subscription = watch((values) => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = setTimeout(() => {
        setBrandAssets({
          coverBannerUrl: values.coverBannerUrl ?? "",
          logoUrl: values.logoUrl ?? "",
          about: values.about ?? "",
        });
      }, 900);
    });
    return () => {
      subscription.unsubscribe();
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [hydrated, watch, setBrandAssets]);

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
    setPortfolioImages(next);
    // Also route through react-hook-form so `isDirty` actually flips true —
    // otherwise the restore-draft effect below (guarded on `isDirty`) never
    // sees this page as touched and keeps resetting freshly uploaded images
    // (and the banner/logo alongside them) back to the stale store snapshot.
    setValue("portfolioImages", next, { shouldDirty: true });
  }

  function removeSlot(idx: number) {
    const next = [...slots];
    next[idx] = { imageUrl: "", category: "Hair Art" };
    setSlots(next);
    setPortfolioImages(next);
    setValue("portfolioImages", next, { shouldDirty: true });
  }

  function onSubmit(data: PortfolioForm) {
    step2.mutate({ ...data, portfolioImages: slots.filter((s) => s.imageUrl) });
  }

  const filledCount = slots.filter((s) => s.imageUrl).length;

  return (
    <div className="mx-auto max-w-5xl">
      {/* Intro banner */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 px-5 py-6 sm:px-8 sm:py-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
          Step 2 of 3
        </span>
        <h1 className="mt-3 text-xl font-extrabold text-white sm:text-2xl">Showcase Your Salon</h1>
        <p className="mt-1 max-w-xl text-sm text-white/75">
          A vibrant portfolio increases booking rates by 60%. Upload high-fidelity photos of your
          best work, your cover banner, and your logo.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* About Your Salon — full width, own row. Optional; left blank, the
            "About the Salon" section simply won't appear on the public page. */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-4 shadow-sm sm:p-6 lg:col-span-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <FileText className="h-[18px] w-[18px]" />
              </span>
              <h2 className="font-bold text-gray-900">About Your Salon</h2>
            </div>
            <span className="text-xs text-gray-400">{about.length} / {ABOUT_MAX}</span>
          </div>
          <textarea
            {...register("about")}
            maxLength={ABOUT_MAX}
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

        {/* Left — brand assets */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <Images className="h-[18px] w-[18px]" />
              </span>
              <h2 className="font-bold text-gray-900">Brand Assets</h2>
            </div>

            <p className="mb-2 text-sm font-medium text-gray-700">Cover Banner</p>
            <ImageUploadTile
              label="Upload Parlour Cover Banner"
              helperText="Recommended 1920×1080px · Max 5MB"
              aspect="banner"
              value={coverBannerUrl}
              onChange={(url) => setValue("coverBannerUrl", url, { shouldValidate: true, shouldDirty: true })}
              onRemove={() => setValue("coverBannerUrl", "", { shouldValidate: true, shouldDirty: true })}
            />

            <p className="mb-2 mt-5 text-sm font-medium text-gray-700">Logo</p>
            <div className="flex items-center gap-4">
              <ImageUploadTile
                label=""
                aspect="circle"
                className="h-20 w-20 shrink-0"
                value={logoUrl}
                onChange={(url) => setValue("logoUrl", url, { shouldValidate: true, shouldDirty: true })}
                onRemove={() => setValue("logoUrl", "", { shouldValidate: true, shouldDirty: true })}
              />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
                  <UserRound className="h-3.5 w-3.5 text-brand-purple-500" /> Logo &amp; Brand Identity
                </p>
                <p className="text-xs text-gray-400">Appears in search results and your salon page.</p>
              </div>
            </div>
          </div>

        </div>

        {/* Right — portfolio grid */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-4 shadow-sm sm:p-6 lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <Images className="h-[18px] w-[18px]" />
              </span>
              <h2 className="font-bold text-gray-900">Work Portfolio Gallery</h2>
            </div>
            <span className="rounded-full bg-brand-purple-50 px-2.5 py-1 text-xs font-semibold text-brand-purple-600">
              {filledCount} / 6 Slots Used
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => {
              const slot = slots[idx];
              return (
                <div key={idx} className="space-y-1.5">
                  <ImageUploadTile
                    label="Add Photo"
                    aspect="square"
                    value={slot?.imageUrl}
                    onChange={(url) => updateSlot(idx, { imageUrl: url })}
                    onRemove={() => removeSlot(idx)}
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-pink-50 px-4 py-3 text-xs text-pink-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            A vibrant portfolio increases booking rates by 60%. Upload high-fidelity images of your
            best haircuts, makeup sessions, or nail designs to build trust.
          </div>
        </div>

        {/* Navigation — stacked in a column on mobile (this row used to cram
            "Back to Basic Info", "Skip for now", and the long "Save &
            Continue..." button onto one line), a normal row again from sm+. */}
        <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between lg:col-span-5">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/parlour/onboarding/basic-info")}
            className="w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Basic Info
          </Button>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <button
              type="button"
              onClick={() => step2.mutate({ portfolioImages: [], videoTourUrl: "" })}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Skip for now
            </button>
            <Button type="submit" variant="magenta" size="lg" disabled={step2.isPending} className="w-full sm:w-auto">
              {step2.isPending ? (
                "Saving…"
              ) : (
                <>
                  {/* Full label reads well at desktop width, but crowded the
                      button on mobile — a short "Continue" there instead. */}
                  <span className="sm:hidden">Continue</span>
                  <span className="hidden sm:inline">Save &amp; Continue to Operating Details</span>
                </>
              )}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
