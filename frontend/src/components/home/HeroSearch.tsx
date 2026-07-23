"use client";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import Image from "next/image";

export function HeroSearch() {
  const router = useRouter();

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

            <button
              onClick={() => router.push("/map")}
              className="mt-8 flex items-center justify-center gap-2 rounded-2xl bg-brand-magenta-500 px-8 py-4 text-base font-semibold text-white shadow-2xl transition-colors hover:bg-brand-magenta-600"
            >
              <Search className="h-5 w-5" />
              Find Parlour
            </button>
          </div>

          {/* Right — hero image */}
          <div className="hidden lg:flex lg:justify-end">
            <div className="relative h-72 w-full max-w-md overflow-hidden rounded-2xl shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&q=80"
                alt="Luxury beauty salon interior"
                fill
                sizes="448px"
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
