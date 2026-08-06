import Image from "next/image";
import { salonCoverImage } from "@/lib/salon-images";
import type { Salon } from "@/types";

interface SalonGalleryProps {
  salon: Salon;
}

/**
 * Just the banner + logo badge now — the portfolio thumbnail strip that
 * used to run underneath it was removed; those same uploaded photos still
 * get their moment as the animated showcase under "About the Salon"
 * (see SalonShowcase), so nothing is lost, just not repeated here too.
 */
export function SalonGallery({ salon }: SalonGalleryProps) {
  const cover = salonCoverImage(salon);

  return (
    <div className="relative h-64 overflow-hidden rounded-2xl sm:h-96">
      <Image
        src={cover}
        alt={salon.name}
        fill
        sizes="100vw"
        className="object-cover"
        priority
      />
      {salon.logoUrl && (
        <div className="absolute bottom-4 left-4 h-16 w-16 overflow-hidden rounded-2xl bg-white shadow-lg ring-2 ring-white sm:h-20 sm:w-20">
          <Image src={salon.logoUrl} alt={`${salon.name} logo`} fill sizes="80px" className="object-cover" />
        </div>
      )}
    </div>
  );
}
