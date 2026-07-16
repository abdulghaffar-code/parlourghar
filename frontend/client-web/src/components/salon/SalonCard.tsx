import Link from "next/link";
import Image from "next/image";
import { MapPin, Star, Gem } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/utils";
import type { Salon } from "@/types";

interface SalonCardProps {
  salon: Salon;
  variant?: "grid" | "list";
}

function SalonCoverImage({ salon }: { salon: Salon }) {
  if (!salon.coverImage) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-brand-purple-50">
        <Gem className="h-8 w-8 text-brand-purple-300" />
      </div>
    );
  }
  return <Image src={salon.coverImage} alt={salon.name} fill className="object-cover" />;
}

export function SalonCard({ salon, variant = "grid" }: SalonCardProps) {
  if (variant === "list") {
    return (
      <div className="flex overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md">
        <div className="relative h-auto w-56 shrink-0">
          {salon.isExpandedRadius && (
            <span className="absolute left-2 top-2 z-10 rounded-full bg-brand-purple-600 px-2 py-0.5 text-xs font-semibold text-white">
              Top Rated
            </span>
          )}
          <SalonCoverImage salon={salon} />
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-bold text-gray-900">{salon.name}</h3>
              <div className="flex items-center gap-1 shrink-0 rounded-full bg-yellow-50 px-2 py-0.5">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-semibold text-gray-700">
                  {salon.rating} ({salon.totalReviews})
                </span>
              </div>
            </div>

            {salon.isExpandedRadius && (
              <p className="mt-1 text-xs font-medium text-brand-magenta-500">
                <MapPin className="mr-1 inline h-3 w-3" />
                {salon.distanceKm?.toFixed(1)} km away — expanded radius match
              </p>
            )}

            <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
              <MapPin className="h-3 w-3 shrink-0" />
              {salon.address}
            </p>

            {salon.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {salon.tags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-brand-purple-50 px-3 py-0.5 text-xs font-medium text-brand-purple-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Starting from</p>
              <p className="text-base font-bold text-brand-magenta-500">
                {formatPrice(salon.startingPrice)}
              </p>
            </div>
            <Link
              href={`/salon/${salon.slug}`}
              className="rounded-lg bg-brand-magenta-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600"
            >
              Select Treatments &amp; Book
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
      <div className="relative h-44 w-full">
        <SalonCoverImage salon={salon} />
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between">
          <h3 className="font-bold text-gray-900">{salon.name}</h3>
          <span className="flex items-center gap-1 text-sm font-semibold text-gray-700">
            <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
            {salon.rating}
          </span>
        </div>

        <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
          <MapPin className="h-3 w-3 shrink-0" />
          {salon.area}, Karachi
        </p>

        <p className="mt-1 text-xs text-gray-400">
          {salon.totalReviews} Verifiable Ratings
        </p>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-sm font-bold text-brand-magenta-500">
            Starts {formatPrice(salon.startingPrice)}
          </span>
        </div>

        <Link
          href={`/salon/${salon.slug}`}
          className={cn(
            "mt-3 block w-full rounded-lg border border-brand-magenta-500 py-2 text-center text-sm font-semibold text-brand-magenta-500 transition-colors hover:bg-brand-magenta-500 hover:text-white"
          )}
        >
          View Complete Menu &amp; Book Appointment
        </Link>
      </div>
    </div>
  );
}
