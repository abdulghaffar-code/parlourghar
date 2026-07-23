import Link from "next/link";
import Image from "next/image";
import { Heart, MapPin, Star } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { salonCoverImage } from "@/lib/salon-images";
import type { Favorite } from "@/types";

interface SavedSalonCardProps {
  favorite: Favorite;
  onRemove?: () => void;
}

export function SavedSalonCard({ favorite, onRemove }: SavedSalonCardProps) {
  const { salon, lastVisited } = favorite;
  if (!salon) return null;

  return (
    <div className="flex overflow-hidden rounded-2xl border bg-white shadow-sm">
      <div className="relative h-auto w-32 shrink-0 sm:w-40">
        <Image
          src={salonCoverImage(salon)}
          alt={salon.name}
          fill
          sizes="(max-width: 640px) 128px, 160px"
          className="object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between">
            <div>
              <p className="font-bold text-gray-900">{salon.name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="h-3 w-3" />
                {salon.address}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-gray-700">
                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                {salon.rating} ({salon.totalReviews} reviews)
              </p>
            </div>
            <button
              onClick={onRemove}
              className="shrink-0 rounded-full p-1 text-brand-magenta-500 hover:bg-brand-magenta-50"
              aria-label="Remove from favorites"
            >
              <Heart className="h-4 w-4 fill-brand-magenta-500" />
            </button>
          </div>

          {salon.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {salon.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-brand-purple-50 px-2 py-0.5 text-xs font-medium text-brand-purple-700"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-magenta-500">
              Fast Rebook
            </p>
            {lastVisited && (
              <p className="text-xs text-gray-400">
                Last visited {formatDate(lastVisited)}
              </p>
            )}
          </div>
          <Link
            href={`/salon/${salon.slug}`}
            className="rounded-lg bg-brand-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-purple-700"
          >
            Book Instantly
          </Link>
        </div>
      </div>
    </div>
  );
}
