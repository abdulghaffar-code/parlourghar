"use client";
import { useEffect } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Clock,
  MapPin,
  CheckCircle2,
  Wifi,
  Wind,
  User2,
  ShieldCheck,
  Navigation,
  Gem,
  Leaf,
} from "lucide-react";
import { ServiceTabs } from "@/components/salon/ServiceTabs";
import { BookingSummary } from "@/components/salon/BookingSummary";
import { ReviewList } from "@/components/salon/ReviewList";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { useSalonBySlug } from "@/hooks/useSalons";
import { useBookingStore } from "@/store/bookingStore";
import { MOCK_SALONS, MOCK_SERVICES } from "@/lib/mock-data";
import type { Review } from "@/types";
import { cn } from "@/lib/utils";

const AMENITY_ICONS: Record<string, React.ReactNode> = {
  "High-Speed WiFi": <Wifi className="h-3.5 w-3.5" />,
  "Centrally Air Conditioned": <Wind className="h-3.5 w-3.5" />,
  "Female Only Staff": <User2 className="h-3.5 w-3.5" />,
  "CCTV Security": <ShieldCheck className="h-3.5 w-3.5" />,
};

const MOCK_REVIEWS: Review[] = [
  {
    id: "r1",
    clientId: "u1",
    clientName: "Sana Khan",
    salonId: "4",
    rating: 5,
    comment:
      "Absolutely amazing experience! The bridal mehendi was intricate and beautiful. Highly recommend Zara's team.",
    createdAt: "2026-09-10T08:00:00Z",
  },
  {
    id: "r2",
    clientId: "u2",
    clientName: "Fatima R.",
    salonId: "4",
    rating: 4,
    comment:
      "The facial treatment was very relaxing. Staff was professional and the salon was immaculate.",
    merchantReply: "Thank you Fatima! We look forward to seeing you again.",
    createdAt: "2026-08-22T10:00:00Z",
  },
];

export default function SalonDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: apiSalon, isLoading } = useSalonBySlug(slug);

  const salon =
    apiSalon ??
    MOCK_SALONS.find((s) => s.slug === slug) ??
    MOCK_SALONS[3];

  const services =
    MOCK_SERVICES[slug] ?? MOCK_SERVICES["zaras-signature-salon"] ?? [];

  const setSalon = useBookingStore((s) => s.setSalon);

  // initialise booking store with this salon (only when it actually changes)
  useEffect(() => {
    setSalon(salon);
  }, [salon.id, setSalon]);

  if (isLoading) {
    return <LoadingSpinner className="py-32" label="Loading salon…" />;
  }

  return (
    <div className="bg-gray-50 pb-16">
      {/* ── Gallery ── */}
      <div className="grid h-64 grid-cols-3 gap-1 sm:h-80">
        <div className="relative col-span-2">
          {salon.images[0] || salon.coverImage ? (
            <Image
              src={salon.images[0] || salon.coverImage}
              alt={salon.name}
              fill
              className="object-cover"
              priority
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-brand-purple-50">
              <Gem className="h-10 w-10 text-brand-purple-300" />
            </div>
          )}
          {/* Salon info overlay */}
          <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-xl bg-white/95 px-4 py-3 shadow-lg backdrop-blur-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-purple-100">
              <Gem className="h-5 w-5 text-brand-purple-600" />
            </div>
            <div>
              <p className="font-bold text-gray-900">{salon.name}</p>
              {salon.isVerified && (
                <p className="flex items-center gap-1 text-xs font-medium text-brand-purple-600">
                  <CheckCircle2 className="h-3 w-3" />
                  ParlourGhar Verified Partner
                </p>
              )}
              <p className="flex items-center gap-1 text-xs text-gray-500">
                <Clock className="h-3 w-3" />
                {salon.operatingHours}
              </p>
            </div>
          </div>
        </div>
        <div className="grid grid-rows-2 gap-1">
          {salon.images.slice(1, 3).map((img, i) => (
            <div key={i} className="relative overflow-hidden">
              <Image src={img} alt="" fill className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* ── Left column ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Services */}
            {services.length > 0 && <ServiceTabs services={services} />}

            {/* Feature cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-brand-purple-50 p-5">
                <Gem className="mb-3 h-7 w-7 text-brand-purple-600" />
                <h4 className="font-bold text-brand-purple-700">Membership Perks</h4>
                <p className="mt-1 text-sm text-gray-600">
                  Get 15% off all services by joining our Platinum Circle. Ask our front
                  desk for more details.
                </p>
              </div>
              <div className="rounded-2xl bg-gray-100 p-5">
                <Leaf className="mb-3 h-7 w-7 text-green-600" />
                <h4 className="font-bold text-gray-800">Sustainable Beauty</h4>
                <p className="mt-1 text-sm text-gray-600">
                  We exclusively use organic, cruelty-free products imported from
                  certified manufacturers.
                </p>
              </div>
            </div>

            {/* Reviews */}
            <ReviewList reviews={MOCK_REVIEWS} averageRating={salon.rating} />
          </div>

          {/* ── Right sidebar ── */}
          <div className="space-y-4">
            <BookingSummary />

            {/* Hours */}
            <div className="rounded-2xl border bg-white p-5 space-y-3">
              <h4 className="flex items-center gap-2 font-semibold text-gray-800">
                <Clock className="h-4 w-4 text-brand-purple-500" />
                Operating Hours
              </h4>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Monday – Sunday</span>
                <span className="font-semibold text-gray-900">
                  {salon.operatingHours.split(" (")[0]}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Status</span>
                <span
                  className={cn(
                    "rounded-full px-3 py-0.5 text-xs font-semibold",
                    salon.isOpenNow
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  )}
                >
                  {salon.isOpenNow ? "Open Now" : "Closed"}
                </span>
              </div>
            </div>

            {/* Amenities */}
            <div className="rounded-2xl border bg-white p-5">
              <h4 className="mb-3 flex items-center gap-2 font-semibold text-gray-800">
                <CheckCircle2 className="h-4 w-4 text-brand-purple-500" />
                Amenities
              </h4>
              <div className="flex flex-wrap gap-2">
                {salon.amenities.map((a) => (
                  <span
                    key={a}
                    className="flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
                  >
                    {AMENITY_ICONS[a] ?? <CheckCircle2 className="h-3 w-3" />}
                    {a}
                  </span>
                ))}
              </div>
            </div>

            {/* Map / Directions */}
            <div className="overflow-hidden rounded-2xl border bg-white">
              <div className="bg-gray-100 px-5 py-8 text-center text-sm text-gray-400">
                [Map Placeholder]
              </div>
              <div className="p-5">
                <p className="font-medium text-gray-900">{salon.address}</p>
                <p className="text-xs text-gray-500">Near Do Talwar Roundabout</p>
                <Link
                  href={`https://www.google.com/maps/search/?api=1&query=${salon.lat},${salon.lng}`}
                  target="_blank"
                  className="mt-3 flex items-center gap-1 text-sm font-semibold text-brand-magenta-500 hover:underline"
                >
                  Get Directions
                  <Navigation className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
