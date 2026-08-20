"use client";
import Image from "next/image";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface PresetImagePickerProps {
  images: string[];
  value?: string;
  onChange: (url: string) => void;
  /** "banner" renders wide 21:9 tiles, "circle" renders round tiles (for a logo). */
  aspect: "banner" | "circle";
}

/**
 * A gallery of ready-made images to pick from, in place of self-uploading
 * one — used for the Cover Banner and Logo (the Portfolio Gallery's own 6
 * work-sample slots stay self-upload; there's no generic stand-in for a
 * salon's actual work). Selecting a tile just sets the same coverBannerUrl
 * / logoUrl the upload flow used to fill, so nothing downstream needs to
 * know the image came from a preset instead of a real upload.
 */
export function PresetImagePicker({ images, value, onChange, aspect }: PresetImagePickerProps) {
  const isBanner = aspect === "banner";

  return (
    <div
      className={cn(
        "grid gap-3",
        isBanner ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-4 sm:grid-cols-7"
      )}
    >
      {images.map((src) => {
        const selected = value === src;
        return (
          <button
            key={src}
            type="button"
            onClick={() => onChange(src)}
            aria-pressed={selected}
            aria-label={selected ? "Selected" : "Select this image"}
            className={cn(
              "group relative overflow-hidden border-2 transition-all",
              isBanner ? "aspect-[21/9] rounded-xl" : "aspect-square rounded-full",
              selected
                ? "border-brand-purple-600 ring-2 ring-brand-purple-200"
                : "border-gray-200 hover:border-brand-purple-300"
            )}
          >
            <Image
              src={src}
              alt=""
              fill
              sizes={isBanner ? "(max-width: 640px) 50vw, 260px" : "80px"}
              className="object-cover"
            />
            {selected && (
              <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-purple-600 text-white shadow">
                <Check className="h-3 w-3" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
