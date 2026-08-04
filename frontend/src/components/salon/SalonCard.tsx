import Link from "next/link";
import Image from "next/image";
import { MapPin, Star } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { salonCoverImage } from "@/lib/salon-images";
import type { Salon } from "@/types";

interface SalonCardProps {
  salon: Salon;
  variant?: "grid" | "list";
}

function SalonCoverImage({ salon, sizes }: { salon: Salon; sizes: string }) {
  return <Image src={salonCoverImage(salon)} alt={salon.name} fill sizes={sizes} className="object-cover" />;
}

export function SalonCard({ salon, variant = "grid" }: SalonCardProps) {
  if (variant === "list") {
    return (
      <div className="flex overflow-hidden rounded-2xl border border-[#F4E1D2]/20 bg-white shadow-sm transition-all hover:shadow-md hover:border-[#B76E79]/20">
        <div className="relative h-auto w-56 shrink-0">
          {salon.isExpandedRadius && (
            <span className="absolute left-2 top-2 z-10 rounded-full bg-gradient-to-r from-[#B76E79] to-[#E88292] px-2 py-0.5 text-xs font-semibold text-white shadow-sm">
              Top Rated
            </span>
          )}
          <SalonCoverImage salon={salon} sizes="224px" />
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-bold text-[#2C2C2C]">{salon.name}</h3>
              <div className="flex items-center gap-1 shrink-0 rounded-full bg-yellow-50 px-2 py-0.5">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-semibold text-gray-700">
                  {salon.rating} ({salon.totalReviews})
                </span>
              </div>
            </div>

            {salon.isExpandedRadius && (
              <p className="mt-1 text-xs font-medium text-[#B76E79]">
                <MapPin className="mr-1 inline h-3 w-3" />
                {salon.distanceKm?.toFixed(1)} km away &mdash; expanded radius match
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
                    className="rounded-full bg-[#B76E79]/5 px-3 py-0.5 text-xs font-medium text-[#B76E79]"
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
              <p className="text-base font-bold text-[#B76E79]">
                {formatPrice(salon.startingPrice)}
              </p>
            </div>
            <Link
              href={`/salon/${salon.slug}`}
              className="rounded-lg bg-gradient-to-r from-[#B76E79] to-[#E88292] px-4 py-2 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B76E79] shadow-sm"
            >
              Select Treatments &amp; Book
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#F4E1D2]/20 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-[#B76E79]/10 hover:border-[#B76E79]/20">
      <div className="relative h-44 w-full">
        {/* Top Rated badge */}
        {salon.rating >= 4.8 && (
          <span className="absolute left-2 top-2 z-10 rounded-full bg-gradient-to-r from-[#B76E79] to-[#E88292] px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
            Top Rated
          </span>
        )}
        {!salon.isOpenNow && (
          <span className="absolute right-2 top-2 z-10 rounded-full bg-gray-900/70 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
            Closed Now
          </span>
        )}
        <SalonCoverImage salon={salon} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
      </div>

      <div className="flex flex-col p-4">
        {/* Name & Rating */}
        <div className="flex items-start justify-between">
          <h3 className="font-bold text-[#2C2C2C] leading-tight line-clamp-1">{salon.name}</h3>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-yellow-50 px-2 py-0.5 text-xs font-semibold text-gray-700 ml-2">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            {salon.rating}
          </span>
        </div>

        {/* Location */}
        <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
          <MapPin className="h-3 w-3 shrink-0" />
          {salon.area}, Karachi
        </p>

        {/* Tags */}
        {salon.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {salon.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#B76E79]/5 px-2 py-0.5 text-[10px] font-medium text-[#B76E79]"
              >
                {tag}
              </span>
            ))}
            <span className="text-[10px] text-gray-400 self-center">
              {salon.totalReviews} reviews
            </span>
          </div>
        )}

        {/* Price */}
        <div className="mt-2.5">
          <span className="text-xs text-gray-500">Starting from</span>
          <span className="ml-1 text-sm font-bold text-[#B76E79]">{formatPrice(salon.startingPrice)}</span>
        </div>

        {/* Two action buttons */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link
            href={`/salon/${salon.slug}`}
            className="flex items-center justify-center rounded-lg border border-[#B76E79]/30 bg-white py-2 text-xs font-semibold text-[#B76E79] transition-all hover:bg-[#B76E79]/5 hover:border-[#B76E79]/50"
          >
            View Parlour
          </Link>
          <Link
            href={`/salon/${salon.slug}`}
            className="flex items-center justify-center rounded-lg bg-gradient-to-r from-[#B76E79] to-[#E88292] py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-[#A05A65] hover:to-[#B76E79] hover:shadow-md"
          >
            Book Now
          </Link>
        </div>
      </div>
    </div>
  );
}
