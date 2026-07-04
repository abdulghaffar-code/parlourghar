"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Image as ImageIcon, Plus, Link2, Info, ArrowLeft, ArrowRight } from "lucide-react";
import { portfolioSchema, type PortfolioForm } from "@/lib/validators/onboarding";
import { useOnboardingStep3 } from "@/hooks/useOnboardingWizard";
import { useOnboardingStore } from "@/store/onboardingStore";
import { uploadsApi } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";

const CATEGORIES = ["Hair Art", "Bridal", "Nails", "Facial", "Other"];

interface PortfolioSlot { imageUrl: string; category: string }

export default function PortfolioPage() {
  const router = useRouter();
  const step3 = useOnboardingStep3();
  const { portfolioImages, setPortfolioImages } = useOnboardingStore();
  const [slots, setSlots] = useState<PortfolioSlot[]>(portfolioImages.slice(0, 6));
  const [uploading, setUploading] = useState<number | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<PortfolioForm>({
    resolver: zodResolver(portfolioSchema),
    defaultValues: { portfolioImages: slots, videoTourUrl: "" },
  });

  async function uploadSlot(idx: number, file: File) {
    setUploading(idx);
    try {
      const res = await uploadsApi.uploadFile(file);
      const updated = [...slots];
      updated[idx] = { imageUrl: res.data.url, category: "Hair Art" };
      setSlots(updated);
      setPortfolioImages(updated);
    } finally {
      setUploading(null);
    }
  }

  function onSubmit(data: PortfolioForm) {
    step3.mutate({ ...data, portfolioImages: slots });
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Complete Your Profile</h1>
      <p className="mt-1 mb-6 text-sm text-gray-500">Step 3 of 4: Showcase your salon&apos;s brilliance to Karachi&apos;s finest.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left — brand assets */}
        <div className="space-y-5">
          <div className="rounded-2xl border bg-white p-6">
            <h2 className="font-bold text-gray-900 mb-4">Main Brand Assets</h2>
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-8 cursor-pointer hover:border-brand-purple-400 hover:bg-brand-purple-50 transition-colors">
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) await uploadsApi.uploadFile(f);
              }} />
              <ImageIcon className="h-8 w-8 text-gray-400 mb-2" />
              <span className="text-sm font-medium text-brand-purple-600">Upload Parlour Cover Banner</span>
              <span className="text-xs text-gray-400 mt-1">Recommended: 1920×1080px (max 5MB)</span>
            </label>
            <div className="mt-3 flex items-center gap-3 p-3 border rounded-xl">
              <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center">
                <ImageIcon className="h-5 w-5 text-gray-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-700">Logo & Brand Identity</p>
                <p className="text-xs text-gray-400">Appear in search results</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-white p-6">
            <h2 className="font-bold text-gray-900 mb-3">Video Showcase</h2>
            <Label>Salon Video Tour Walkthrough Link (Optional)</Label>
            <div className="relative">
              <Link2 className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input {...register("videoTourUrl")} placeholder="Youtube or Vimeo portfolio link" className="pl-9" />
            </div>
            {errors.videoTourUrl && <p className="mt-1 text-xs text-red-500">{errors.videoTourUrl.message}</p>}
          </div>
        </div>

        {/* Right — portfolio grid */}
        <div className="rounded-2xl border bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900">Work Portfolio Gallery</h2>
            <span className="text-xs text-gray-400">{slots.filter(s => s.imageUrl).length} / 6 Slots Used</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => {
              const slot = slots[idx];
              return (
                <label key={idx} className="relative aspect-square cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-gray-200 hover:border-brand-purple-400 transition-colors">
                  <input type="file" accept="image/*" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadSlot(idx, f); }} />
                  {slot?.imageUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={slot.imageUrl} alt="" className="h-full w-full object-cover" />
                      <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
                        <span className="text-[10px] font-bold uppercase text-white">{slot.category}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center">
                      {uploading === idx ? (
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-brand-purple-600 border-t-transparent" />
                      ) : (
                        <>
                          <Plus className="h-5 w-5 text-brand-purple-300" />
                          <span className="mt-1 text-xs text-gray-400">Upload Image</span>
                        </>
                      )}
                    </div>
                  )}
                </label>
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 px-4 py-3 text-xs text-blue-600">
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            A vibrant portfolio increases booking rates by 60%. Upload high-fidelity images of your best haircuts, makeup sessions, or nail designs to build trust.
          </div>
        </div>

        {/* Navigation */}
        <div className="lg:col-span-2 flex items-center justify-between border-t pt-6">
          <Button type="button" variant="outline" onClick={() => router.push("/onboarding/verification")}>
            <ArrowLeft className="h-4 w-4" /> Back to Step 2
          </Button>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => step3.mutate({ portfolioImages: [], videoTourUrl: "" })} className="text-sm text-gray-500 hover:text-gray-700">
              Skip for now
            </button>
            <Button type="submit" variant="magenta" size="lg" disabled={step3.isPending}>
              {step3.isPending ? "Saving…" : "Save & Continue to Operating Details"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
