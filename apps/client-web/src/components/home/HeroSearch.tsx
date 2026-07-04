"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Sparkles, Search } from "lucide-react";
import Image from "next/image";

const KARACHI_AREAS = [
  "Clifton", "DHA Phase 1-6", "Gulshan-e-Iqbal", "Bahria Town",
  "PECHS", "KDA Scheme 1", "North Nazimabad", "Nazimabad",
  "Liaquatabad", "Orangi Town", "Korangi", "Defence",
  "Saddar", "Malir", "Landhi",
];

export function HeroSearch() {
  const router = useRouter();
  const [area, setArea] = useState("");
  const [service, setService] = useState("");

  function handleSearch() {
    const params = new URLSearchParams();
    if (area) params.set("area", area);
    if (service) params.set("service", service);
    router.push(`/find-parlour?${params.toString()}`);
  }

  return (
    <section className="relative overflow-hidden bg-brand-purple-600 pb-16 pt-12">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-purple-700 via-brand-purple-600 to-brand-purple-500 opacity-90" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          {/* Left — copy */}
          <div>
            <h1 className="text-4xl font-extrabold leading-tight text-white sm:text-5xl">
              Premium Beauty &amp; <br />
              Salon Bookings in <br />
              <span className="text-brand-magenta-300">Karachi</span>
            </h1>
            <p className="mt-4 max-w-md text-base text-white/80">
              Discover top-rated beauty artists and spas in your locality.
              Real-time availability, verified reviews, and instant bookings.
            </p>

            {/* Search bar */}
            <div className="mt-8 flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:flex-row">
              {/* Area selector */}
              <div className="flex flex-1 items-center gap-2 border-b px-4 py-3 sm:border-b-0 sm:border-r">
                <MapPin className="h-4 w-4 shrink-0 text-brand-purple-500" />
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full bg-transparent text-sm text-gray-700 outline-none"
                  aria-label="Select area"
                >
                  <option value="">Select Your Area</option>
                  {KARACHI_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              {/* Service input */}
              <div className="flex flex-1 items-center gap-2 px-4 py-3">
                <Sparkles className="h-4 w-4 shrink-0 text-brand-purple-400" />
                <input
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  placeholder="Desired Service / Treatment"
                  className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
                />
              </div>

              {/* CTA */}
              <button
                onClick={handleSearch}
                className="flex items-center justify-center gap-2 bg-brand-magenta-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-600 sm:rounded-r-2xl"
              >
                <Search className="h-4 w-4" />
                Search Now
              </button>
            </div>
          </div>

          {/* Right — hero image */}
          <div className="hidden lg:flex lg:justify-end">
            <div className="relative h-72 w-full max-w-md overflow-hidden rounded-2xl shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&q=80"
                alt="Luxury beauty salon interior"
                fill
                className="object-cover"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
