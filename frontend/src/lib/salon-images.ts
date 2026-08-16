import type { Salon } from "@/types";

// Shown for salons that haven't uploaded photos yet
const FALLBACK_IMAGES = [
  "/stock/unsplash-1560066984-138dadb4c035.jpg",
  "/stock/unsplash-1470259078422-826894b933aa.jpg",
  "/stock/unsplash-1633681926022-84c23e8cb2d6.jpg",
  "/stock/unsplash-1522337660859-02fbefca4702.jpg",
];

function hashKey(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return hash;
}

export function fallbackImageFor(salon: Pick<Salon, "id" | "name">, offset = 0) {
  const key = salon.id || salon.name;
  return FALLBACK_IMAGES[(hashKey(key) + offset) % FALLBACK_IMAGES.length];
}

export function salonCoverImage(salon: Salon) {
  // Uploaded banner first (onboarding/media page), then legacy cover image,
  // then first gallery photo, then a themed fallback so a salon without any
  // uploads never renders a broken image.
  return (
    salon.coverBannerUrl ||
    salon.coverImage ||
    salon.galleryImages?.[0] ||
    salon.images?.[0] ||
    fallbackImageFor(salon)
  );
}

/** Uploaded gallery photos (portfolio), falling back to legacy images if empty. */
export function salonGalleryImages(salon: Salon): string[] {
  const gallery = salon.galleryImages?.length ? salon.galleryImages : salon.images ?? [];
  return gallery.filter(Boolean);
}
