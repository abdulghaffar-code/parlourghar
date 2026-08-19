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
    <div className="flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm sm:flex-row">
      <div className="relative h-40 w-full shrink-0 sm:h-auto sm:w-40">
        <Image
          src={salonCoverImage(salon)}
          alt={salon.name}
          fill
          sizes="(max-width: 640px) 100vw, 160px"
          className="object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4 min-w-0">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-bold text-gray-900">{salon.name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{salon.address}</span>
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-gray-700">
                <Star className="h-3 w-3 shrink-0 fill-yellow-400 text-yellow-400" />
                {salon.rating ?? "—"} ({salon.totalReviews ?? 0} reviews)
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

          {/* Optimistic entries (just-tapped favorite, real record still in
              flight — see useAddFavorite) may only have a partial salon
              record; guard every optional field instead of assuming the
              full shape is always there. */}
          {(salon.tags?.length ?? 0) > 0 && (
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          {lastVisited ? (
            <p className="text-xs text-gray-400">
              Last visited {formatDate(lastVisited)}
            </p>
          ) : (
            <span />
          )}
          <Link
            href={`/salon/${salon.slug}`}
            className="shrink-0 rounded-lg bg-brand-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-purple-700"
          >
            Book Instantly
          </Link>
        </div>
      </div>
    </div>
  );
}
