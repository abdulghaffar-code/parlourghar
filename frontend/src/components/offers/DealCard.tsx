import Image from "next/image";
import Link from "next/link";
import { Clock } from "lucide-react";
import { CountdownTimer } from "./CountdownTimer";
import { formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Offer } from "@/types";

const BADGE_STYLES: Record<string, string> = {
  "-25% OFF": "bg-brand-magenta-500 text-white",
  "Bridal Special": "bg-brand-purple-600 text-white",
  "Trending": "bg-orange-500 text-white",
};

export function DealCard({ offer }: { offer: Offer }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative h-44">
        <Image
          src={offer.imageUrl}
          alt={offer.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
        {offer.badge && (
          <span
            className={cn(
              "absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-bold",
              BADGE_STYLES[offer.badge] ?? "bg-gray-800 text-white"
            )}
          >
            {offer.badge}
          </span>
        )}
        <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-xs text-white">
          <Clock className="h-3 w-3" />
          {offer.durationMins} Mins
        </span>
      </div>

      <div className="p-4">
        <h3 className="font-bold text-gray-900">{offer.title}</h3>
        <p className="mt-1 text-xs text-gray-500 line-clamp-2">{offer.description}</p>

        <div className="mt-3 flex items-center gap-3">
          <span className="text-lg font-extrabold text-brand-magenta-500">
            {formatPrice(offer.discountedPrice)}
          </span>
          <span className="text-sm text-gray-400 line-through">
            {formatPrice(offer.originalPrice)}
          </span>
        </div>

        <div className="mt-3 rounded-lg bg-gray-50 px-3 py-2">
          <CountdownTimer expiresAt={offer.expiresAt} />
        </div>

        <Link
          href={`/find-parlour?service=${encodeURIComponent(offer.title)}`}
          className="mt-4 block w-full rounded-xl border border-brand-magenta-400 py-2 text-center text-sm font-semibold text-brand-magenta-500 transition-colors hover:bg-brand-magenta-500 hover:text-white"
        >
          Activate Deal &amp; Book Slot
        </Link>
      </div>
    </div>
  );
}
