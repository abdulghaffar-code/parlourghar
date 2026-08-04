"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Images, Info, ArrowLeft, ArrowRight, Sparkles, UserRound } from "lucide-react";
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

export default function PortfolioPage() {
  const router = useRouter();
  const step2 = useOnboardingStep2();
  const hydrated = useHydration();
  const pushToast = useToastStore((s) => s.push);
  const { portfolioImages, setPortfolioImages, brandAssets, setBrandAssets } = useOnboardingStore();
  const [slots, setSlots] = useState<PortfolioSlot[]>(portfolioImages.slice(0, 6));

  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isDirty } } = useForm<PortfolioForm>({
    resolver: zodResolver(portfolioSchema),
    defaultValues: { portfolioImages: slots, coverBannerUrl: brandAssets.coverBannerUrl, logoUrl: brandAssets.logoUrl },
  });

  const coverBannerUrl = watch("coverBannerUrl") ?? "";
  const logoUrl = watch("logoUrl") ?? "";

  // Restore the saved draft once the persisted store rehydrates — and again
  // when the DB sync (OnboardingShell) fills data on a fresh browser. Never
  // clobber what the user has already changed.
  useEffect(() => {
    if (!hydrated || isDirty) return;
    if (portfolioImages.length || brandAssets.coverBannerUrl || brandAssets.logoUrl || brandAssets.videoTourUrl) {
      setSlots(portfolioImages.slice(0, 6));
      reset({
        portfolioImages: portfolioImages.slice(0, 6),
        coverBannerUrl: brandAssets.coverBannerUrl,
        logoUrl: brandAssets.logoUrl,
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
      });
      pushToast({
        variant: "success",
        title: "Progress saved",
        description: "You can safely continue later — nothing is lost.",
      });
    }
    window.addEventListener("pg:save-progress", handleSaveProgress);
    return () => window.removeEventListener("pg:save-progress", handleSaveProgress);
  }, [slots, setPortfolioImages, setBrandAssets, watch, pushToast]);

  function updateSlot(idx: number, patch: Partial<PortfolioSlot>) {
    setSlots((prev) => {
      const next = [...prev];
      const current = next[idx] ?? { imageUrl: "", category: "Hair Art" };
      next[idx] = { ...current, ...patch };
      setPortfolioImages(next);
      return next;
    });
  }

  function removeSlot(idx: number) {
    setSlots((prev) => {
      const next = [...prev];
      next[idx] = { imageUrl: "", category: "Hair Art" };
      setPortfolioImages(next);
      return next;
    });
  }

  function onSubmit(data: PortfolioForm) {
    step2.mutate({ ...data, portfolioImages: slots.filter((s) => s.imageUrl) });
  }

  const filledCount = slots.filter((s) => s.imageUrl).length;

  return (
    <div className="mx-auto max-w-5xl">
      {/* Intro banner */}
      <div className="mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 px-8 py-7">          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
          <Sparkles className="h-3 w-3" /> Step 2 of 3
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-white">Showcase Your Salon</h1>
        <p className="mt-1 max-w-xl text-sm text-white/75">
          A vibrant portfolio increases booking rates by 60%. Upload high-fidelity photos of your
          best work, your cover banner, and your logo.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left — brand assets */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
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
              onChange={(url) => setValue("coverBannerUrl", url, { shouldValidate: true })}
              onRemove={() => setValue("coverBannerUrl", "", { shouldValidate: true })}
            />

            <p className="mb-2 mt-5 text-sm font-medium text-gray-700">Logo</p>
            <div className="flex items-center gap-4">
              <ImageUploadTile
                label=""
                aspect="circle"
                className="h-20 w-20 shrink-0"
                value={logoUrl}
                onChange={(url) => setValue("logoUrl", url, { shouldValidate: true })}
                onRemove={() => setValue("logoUrl", "", { shouldValidate: true })}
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
        <div className="rounded-2xl border bg-white p-6 shadow-sm lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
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

        {/* Navigation */}
        <div className="flex items-center justify-between border-t pt-6 lg:col-span-5">
          <Button type="button" variant="outline" onClick={() => router.push("/parlour/onboarding/basic-info")}>
            <ArrowLeft className="h-4 w-4" /> Back to Basic Info
          </Button>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => step2.mutate({ portfolioImages: [], videoTourUrl: "" })}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Skip for now
            </button>
            <Button type="submit" variant="magenta" size="lg" disabled={step2.isPending}>
              {step2.isPending ? "Saving…" : "Save & Continue to Operating Details"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
