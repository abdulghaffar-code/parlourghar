"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { salonCoverImage, salonGalleryImages } from "@/lib/salon-images";
import { cn } from "@/lib/utils";
import type { Salon } from "@/types";

interface SalonShowcaseProps {
  salon: Salon;
}

const SLIDE_MS = 5000;
const FADE_MS = 1600;

/**
 * Full-width, auto-playing crossfade of the salon's uploaded portfolio
 * photos (up to the 6 the owner can add from their dashboard) — the same
 * set the banner used to show, just presented as a slow, ambient showcase
 * under "About the Salon" instead of a row of click-to-zoom thumbnails.
 */
export function SalonShowcase({ salon }: SalonShowcaseProps) {
  const cover = salonCoverImage(salon);
  const images = salonGalleryImages(salon).filter((src) => src !== cover).slice(0, 6);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % images.length), SLIDE_MS);
    return () => clearInterval(id);
  }, [images.length]);

  if (images.length === 0) return null;

  return (
    <div className="relative h-72 w-full overflow-hidden rounded-2xl sm:h-[420px]">
      {images.map((src, i) => (
        <div
          key={src + i}
          className={cn(
            "absolute inset-0 ease-in-out",
            i === index ? "z-10 opacity-100" : "z-0 opacity-0"
          )}
          style={{ transition: `opacity ${FADE_MS}ms ease-in-out` }}
        >
          <Image
            src={src}
            alt={`${salon.name} — showcase photo ${i + 1}`}
            fill
            sizes="100vw"
            // Slow, continuous Ken-Burns drift on every slide (not just the
            // active one) so nothing ever restarts from scratch mid-zoom —
            // that's what made switching slides look like it "jumped".
            className="object-cover [animation:showcase-zoom_16s_ease-in-out_infinite_alternate]"
            priority={i === 0}
          />
        </div>
      ))}

      {/* Bottom gradient so the dot controls stay legible over any photo */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent" />

      {images.length > 1 && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              className={cn(
                "h-2 rounded-full transition-all",
                i === index ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/75"
              )}
            />
          ))}
        </div>
      )}

      <style>{`
        @keyframes showcase-zoom {
          from { transform: scale(1); }
          to { transform: scale(1.06); }
        }
      `}</style>
    </div>
  );
}
