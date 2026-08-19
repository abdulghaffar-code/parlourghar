import Link from "next/link";
import Image from "next/image";
import { MapPin, Star, Heart } from "lucide-react";
import { formatPrice, cn } from "@/lib/utils";
import { salonCoverImage } from "@/lib/salon-images";
import { useFavorites, useAddFavorite, useRemoveFavorite } from "@/hooks/useFavorites";
import { useGuestGuard } from "@/hooks/useGuestGuard";
import { LoginPromptModal } from "@/components/shared/LoginPromptModal";
import type { Salon } from "@/types";

interface SalonCardProps {
  salon: Salon;
  variant?: "grid" | "list";
}

function SalonCoverImage({ salon, sizes }: { salon: Salon; sizes: string }) {
  return <Image src={salonCoverImage(salon)} alt={salon.name} fill sizes={sizes} className="object-cover" />;
}

export function SalonCard({ salon, variant = "grid" }: SalonCardProps) {
  // Hooks run unconditionally regardless of variant (rules of hooks) — only
  // the Fresha-style grid card below actually uses the favorite toggle.
  const { requireAuth, showLoginModal, closeLoginModal } = useGuestGuard();
  const { data: favorites } = useFavorites();
  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();
  const favorite = favorites?.find((f) => f.salon?.id === salon.id);
  const isFavorite = Boolean(favorite);

  function toggleFavorite(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    requireAuth(() => {
      if (favorite) removeFavorite.mutate(favorite.id);
      else addFavorite.mutate({ salonId: salon.id, salon });
    });
  }

  if (variant === "list") {
    return (
      <div className="flex overflow-hidden rounded-3xl border border-[#F6D6DB]/40 bg-white shadow-sm transition-all hover:shadow-xl hover:shadow-[#B8536B]/10 hover:border-[#B8536B]/30">
        <div className="relative h-auto w-56 shrink-0">
          {salon.isExpandedRadius && (
            <span className="absolute left-2 top-2 z-10 rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-2 py-0.5 text-xs font-semibold text-white shadow-sm">
              Top Rated
            </span>
          )}
          <SalonCoverImage salon={salon} sizes="224px" />
        </div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-bold text-[#2B1E20]">{salon.name}</h3>
              <div className="flex items-center gap-1 shrink-0 rounded-full bg-yellow-50 px-2 py-0.5">
                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-semibold text-gray-700">
                  {salon.rating} ({salon.totalReviews})
                </span>
              </div>
            </div>

            {salon.isExpandedRadius && (
              <p className="mt-1 text-xs font-medium text-[#B8536B]">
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
                    className="rounded-full bg-[#B8536B]/5 px-3 py-0.5 text-xs font-medium text-[#B8536B]"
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
              <p className="text-base font-bold text-[#B8536B]">
                {formatPrice(salon.startingPrice)}
              </p>
            </div>
            <Link
              href={`/salon/${salon.slug}`}
              className="rounded-full bg-gradient-to-r from-[#B8536B] to-[#E8A5AE] px-4 py-2 text-sm font-semibold text-white transition-all hover:from-[#A05A65] hover:to-[#B8536B] shadow-sm"
            >
              Select Treatments &amp; Book
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ── Fresha-style card ───────────────────────────────────────────────────
  // Photo on top (rounded corners, a badge top-left, a favorite heart
  // top-right) with the name/rating/location/category sitting in plain
  // text below the photo — not overlaid on it. The whole card is a single
  // link, same as Fresha's listing cards.
  return (
    <>
      <Link href={`/salon/${salon.slug}`} className="group block w-full">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F6D6DB]/30">
          <div className="absolute inset-0 overflow-hidden transition-transform duration-300 ease-out group-hover:scale-[1.04]">
            <Image
              src={salonCoverImage(salon)}
              alt={`${salon.name}, ${salon.area}, Karachi`}
              fill
              sizes="(max-width: 640px) 87vw, (max-width: 1024px) 48vw, 32vw"
              className="object-cover"
            />
          </div>

          {/* Top-left: featured badge — only shown for top-rated salons,
              same slot Fresha uses for its "New"/"Deals" tags. */}
          {salon.rating >= 4.8 && (
            <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#2B1E20] shadow-sm">
              Featured
            </span>
          )}

          {/* Top-right: favorite heart, wired to the same favorites API as
              the rest of the site. preventDefault + stopPropagation keep a
              click here from also following the card's Link. */}
          <button
            onClick={toggleFavorite}
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition-transform hover:scale-105"
          >
            <Heart
              className={cn(
                "h-4 w-4 transition-colors",
                isFavorite ? "fill-[#B8536B] text-[#B8536B]" : "text-[#2B1E20]/45"
              )}
            />
          </button>
        </div>

        <div className="mt-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-display text-base font-semibold text-[#2B1E20]">
              {salon.name}
            </h3>
            <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-[#2B1E20]">
              <Star className="h-3.5 w-3.5 fill-[#2B1E20] text-[#2B1E20]" />
              {salon.rating.toFixed(1)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm text-[#2B1E20]/55">{salon.area}, Karachi</p>
          <p className="mt-0.5 truncate text-sm text-[#2B1E20]/55">
            {salon.tags[0] ?? "Salon"} · {(salon.viewCount ?? 0).toLocaleString()} views
          </p>
        </div>
      </Link>

      <LoginPromptModal open={showLoginModal} onClose={closeLoginModal} redirectTo="/" />
    </>
  );
}
