"use client";
import { useState, useEffect } from "react";
import { Images, Upload, Trash2, RefreshCw, ImagePlus, UserRound, FileText, Check } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardApi, uploadsApi } from "@/lib/api-client";
import { ImageUploadTile } from "@/components/parlour/onboarding/ImageUploadTile";
import { PresetImagePicker } from "@/components/parlour/onboarding/PresetImagePicker";
import { PRESET_BANNERS, PRESET_LOGOS } from "@/lib/salon-presets";
import { Button } from "@/components/ui/button";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";

const ABOUT_MAX = 600;

interface MediaData {
  coverBannerUrl?: string;
  logoUrl?: string;
  about?: string;
  galleryImages?: string[];
}

export default function MediaPage() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  // Fetch existing media from the salon profile — includes anything uploaded
  // during registration (onboarding step 2) so it all shows up here too.
  const { data: media, isLoading } = useQuery<MediaData>({
    queryKey: ["salon-media"],
    queryFn: () => dashboardApi.getMedia().then((r) => r.data),
  });

  const [coverBanner, setCoverBanner] = useState("");
  const [logo, setLogo] = useState("");
  const [about, setAbout] = useState("");
  const [gallery, setGallery] = useState<string[]>([]);

  // Sync state with fetched data
  useEffect(() => {
    if (media) {
      setCoverBanner(media.coverBannerUrl ?? "");
      setLogo(media.logoUrl ?? "");
      setAbout(media.about ?? "");
      setGallery(media.galleryImages ?? []);
    }
  }, [media]);

  const saveMedia = useMutation({
    mutationFn: () =>
      dashboardApi.updateMedia({
        coverBannerUrl: coverBanner,
        logoUrl: logo,
        about,
        galleryImages: gallery,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["salon-media"] });
      qc.invalidateQueries({ queryKey: ["salon"] });
      qc.invalidateQueries({ queryKey: ["salon-completeness"] });
      pushToast({ variant: "success", title: "Media updated", description: "Your media assets have been saved and now appear on your salon profile." });
    },
    onError: () => {
      pushToast({ variant: "error", title: "Save failed", description: "Couldn't update your media. Please try again." });
    },
  });

  function updateGallerySlot(idx: number, url: string) {
    setGallery((prev) => {
      const next = [...prev];
      next[idx] = url;
      return next;
    });
  }

  function removeGallerySlot(idx: number) {
    setGallery((prev) => {
      const next = [...prev];
      next[idx] = "";
      return next;
    });
  }

  const filledCount = gallery.filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-purple-700">Media &amp; Gallery Management</h1>
          <p className="text-sm text-gray-500">
            Upload, update, or replace your salon&apos;s brand images, banner, and portfolio gallery.
          </p>
        </div>
        <Button variant="magenta" onClick={() => saveMedia.mutate()} disabled={saveMedia.isPending}>
          {saveMedia.isPending ? "Saving…" : "Save All Changes"}
        </Button>
      </div>

      {/* Info banner for skipped uploads */}
      {!coverBanner && !logo && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
          <Upload className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Complete your media setup</p>
            <p className="text-xs text-amber-600">
              It looks like you haven&apos;t uploaded a banner or logo during registration. Upload them here to make your salon profile stand out.
            </p>
          </div>
        </div>
      )}

      {/* About Your Salon — its own full-width row, above both Brand Assets
          and Portfolio Gallery. Optional; left blank, the section simply
          doesn't appear on the public salon page at all (no generic
          placeholder text shown in its place). */}
      <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
              <FileText className="h-[18px] w-[18px]" />
            </span>
            <h2 className="font-bold text-gray-900">About Your Salon</h2>
          </div>
          <span className="text-xs text-gray-400">{about.length} / {ABOUT_MAX}</span>
        </div>
        <textarea
          value={about}
          onChange={(e) => setAbout(e.target.value.slice(0, ABOUT_MAX))}
          rows={4}
          placeholder="Tell clients what makes your salon special: your specialties, experience, and what to expect…"
          className="w-full resize-none rounded-xl border border-input bg-white px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
        />
        <p className="mt-2 text-xs text-gray-400">
          Optional. Shown as &quot;About the Salon&quot; on your public profile. Leave it
          blank and that section won&apos;t appear at all.
        </p>
        <div className="mt-4 flex justify-end">
          <Button variant="magenta" size="sm" onClick={() => saveMedia.mutate()} disabled={saveMedia.isPending}>
            {saveMedia.isPending ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left — Brand Assets */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <Images className="h-[18px] w-[18px]" />
              </span>
              <h2 className="font-bold text-gray-900">Brand Assets</h2>
            </div>

            <p className="mb-2 text-sm font-medium text-gray-700">Cover Banner</p>
            <p className="mb-2.5 text-xs text-gray-400">Pick one — tap to select.</p>
            <PresetImagePicker
              images={PRESET_BANNERS}
              aspect="banner"
              value={coverBanner}
              onChange={(url) => setCoverBanner(url)}
            />

            <p className="mb-2 mt-5 flex items-center gap-1.5 text-sm font-medium text-gray-700">
              <UserRound className="h-3.5 w-3.5 text-brand-purple-500" /> Logo
            </p>
            <p className="mb-2.5 text-xs text-gray-400">Appears in search results and your salon page.</p>
            <PresetImagePicker
              images={PRESET_LOGOS}
              aspect="circle"
              value={logo}
              onChange={(url) => setLogo(url)}
            />
            <div className="mt-4 flex justify-end">
              <Button variant="magenta" size="sm" onClick={() => saveMedia.mutate()} disabled={saveMedia.isPending}>
                {saveMedia.isPending ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </div>

          {/* Quick stats */}
          <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Media Summary</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Cover Banner</span>
                <span className={cn("flex items-center gap-1 font-medium", coverBanner ? "text-green-600" : "text-amber-500")}>
                  {coverBanner ? (<><Check className="h-3.5 w-3.5" /> Uploaded</>) : "Missing"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Logo</span>
                <span className={cn("flex items-center gap-1 font-medium", logo ? "text-green-600" : "text-amber-500")}>
                  {logo ? (<><Check className="h-3.5 w-3.5" /> Uploaded</>) : "Missing"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">About Section</span>
                <span className={cn("flex items-center gap-1 font-medium", about ? "text-green-600" : "text-amber-500")}>
                  {about ? (<><Check className="h-3.5 w-3.5" /> Added</>) : "Not added"}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Gallery Images</span>
                <span className="font-medium text-brand-purple-600">{filledCount} / 6</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right — Portfolio Gallery */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6 shadow-sm lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-purple-100 text-brand-purple-600">
                <ImagePlus className="h-[18px] w-[18px]" />
              </span>
              <h2 className="font-bold text-gray-900">Portfolio Gallery</h2>
            </div>
            <span className="rounded-full bg-brand-purple-50 px-2.5 py-1 text-xs font-semibold text-brand-purple-600">
              {filledCount} / 6 Slots Used
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => {
              const imageUrl = gallery[idx] ?? "";
              return (
                <ImageUploadTile
                  key={idx}
                  label="Add Photo"
                  aspect="square"
                  value={imageUrl}
                  onChange={(url) => updateGallerySlot(idx, url)}
                  onRemove={() => removeGallerySlot(idx)}
                />
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-pink-50 px-4 py-3 text-xs text-pink-600">
            <Images className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Upload high-quality photos of your best work (haircuts, makeup, nails, and salon ambiance) to
            attract more clients and build trust.
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="magenta" size="sm" onClick={() => saveMedia.mutate()} disabled={saveMedia.isPending}>
              {saveMedia.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
