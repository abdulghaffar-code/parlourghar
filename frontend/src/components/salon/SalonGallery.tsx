"use client";
import { useState } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight, Images } from "lucide-react";
import { salonCoverImage, salonGalleryImages, fallbackImageFor } from "@/lib/salon-images";
import type { Salon } from "@/types";

interface SalonGalleryProps {
  salon: Salon;
}

/**
 * Every photo the salon owner has actually uploaded — previously this page
 * only ever pulled the first 2 gallery images (galleryTwo/galleryThree) and
 * silently dropped the rest, so a salon with 10 portfolio photos only ever
 * showed 3 total. Cover image is deliberately excluded from the strip so a
 * banner-only salon (no gallery uploads) doesn't show one duplicated photo.
 */
export function SalonGallery({ salon }: SalonGalleryProps) {
  const cover = salonCoverImage(salon);
  const gallery = salonGalleryImages(salon).filter((src) => src !== cover);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Grid shows up to 4 thumbnails; anything beyond that collapses into a
  // "+N" tile on the last visible one so the layout never grows unbounded.
  const visibleCount = 4;
  const visible = gallery.slice(0, visibleCount);
  const extraCount = Math.max(0, gallery.length - visibleCount);

  function openAt(index: number) {
    setLightboxIndex(index);
  }

  function closeLightbox() {
    setLightboxIndex(null);
  }

  function showPrev() {
    setLightboxIndex((i) => (i === null ? null : (i - 1 + gallery.length) % gallery.length));
  }

  function showNext() {
    setLightboxIndex((i) => (i === null ? null : (i + 1) % gallery.length));
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* Banner */}
        <div className="relative h-64 overflow-hidden rounded-2xl sm:h-96 lg:col-span-2">
          <Image
            src={cover}
            alt={salon.name}
            fill
            sizes="(max-width: 1024px) 100vw, 66vw"
            className="object-cover"
            priority
          />
          {salon.logoUrl && (
            <div className="absolute bottom-4 left-4 h-16 w-16 overflow-hidden rounded-2xl bg-white shadow-lg ring-2 ring-white sm:h-20 sm:w-20">
              <Image src={salon.logoUrl} alt={`${salon.name} logo`} fill sizes="80px" className="object-cover" />
            </div>
          )}
        </div>

        {/* Portfolio thumbnails — all of them, not just the first two */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          {(visible.length > 0 ? visible : [fallbackImageFor(salon, 1), fallbackImageFor(salon, 2)]).map(
            (src, i) => {
              const isLastVisibleWithMore = i === visible.length - 1 && extraCount > 0;
              return (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => openAt(i)}
                  disabled={visible.length === 0}
                  className="group relative h-32 overflow-hidden rounded-2xl sm:h-[186px] disabled:cursor-default"
                >
                  <Image
                    src={src}
                    alt={`${salon.name} — photo ${i + 1}`}
                    fill
                    sizes="(max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {isLastVisibleWithMore && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg font-bold text-white backdrop-blur-[1px]">
                      +{extraCount}
                    </div>
                  )}
                </button>
              );
            }
          )}
        </div>
      </div>

      {gallery.length > 0 && (
        <button
          type="button"
          onClick={() => openAt(0)}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-purple-700 hover:underline"
        >
          <Images className="h-4 w-4" />
          View all {gallery.length} photo{gallery.length > 1 ? "s" : ""}
        </button>
      )}

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
          onClick={closeLightbox}
        >
          <button
            onClick={closeLightbox}
            aria-label="Close gallery"
            className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-4"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-4"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            className="relative h-full max-h-[80vh] w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={gallery[lightboxIndex]}
              alt={`${salon.name} — photo ${lightboxIndex + 1}`}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>

          <p className="absolute bottom-4 text-sm font-medium text-white/70">
            {lightboxIndex + 1} / {gallery.length}
          </p>
        </div>
      )}
    </>
  );
}
