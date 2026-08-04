import { Heart } from "lucide-react";
import Image from "next/image";
import type { Stylist } from "@/types";

interface StylistAvatarProps {
  stylist: Stylist;
  salonName: string;
  onRemove?: () => void;
}

export function StylistAvatar({ stylist, salonName, onRemove }: StylistAvatarProps) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="relative">
        {stylist.avatarUrl ? (
          <div className="relative h-16 w-16 overflow-hidden rounded-2xl">
            <Image
              src={stylist.avatarUrl}
              alt={stylist.name}
              fill
              sizes="64px"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-purple-100 text-xl font-bold text-brand-purple-700">
            {stylist.name.charAt(0)}
          </div>
        )}
        <button
          onClick={onRemove}
          className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-magenta-500 shadow"
          aria-label="Remove from favorites"
        >
          <Heart className="h-3 w-3 fill-white text-white" />
        </button>
      </div>
      <div>
        <p className="text-xs font-semibold text-gray-900">{stylist.name}</p>
        <p className="text-xs text-gray-500">{salonName}</p>
      </div>
    </div>
  );
}
