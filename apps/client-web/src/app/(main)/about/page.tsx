import type { Metadata } from "next";
import Link from "next/link";
import { authWebUrl } from "@/lib/auth-redirect";

export const metadata: Metadata = { title: "About Us" };

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <div className="bg-brand-purple-600 py-20 text-center">
        <h1 className="text-4xl font-extrabold text-white">About ParlourGhar</h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-white/75">
          Pakistan&apos;s most trusted digital marketplace for beauty and wellness
          services — connecting Karachi with elite salon professionals since 2024.
        </p>
      </div>

      {/* Mission */}
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
          <div>
            <h2 className="mb-4 text-2xl font-bold text-gray-900">Our Mission</h2>
            <p className="text-gray-600 leading-relaxed">
              We believe every person in Karachi deserves access to premium beauty
              services without the hassle of phone calls, unreliable bookings, or
              unexpected power cuts ruining their experience. ParlourGhar solves all
              three.
            </p>
          </div>
          <div>
            <h2 className="mb-4 text-2xl font-bold text-gray-900">Why ParlourGhar?</h2>
            <ul className="space-y-3 text-gray-600">
              <li className="flex gap-2">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-magenta-500" />
                Every partner salon is verified for quality and hygiene
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-magenta-500" />
                Backup-generator filter for load-shedding areas
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-magenta-500" />
                Pay at the salon — no upfront cost, ever
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-magenta-500" />
                Real-time availability with instant slot booking
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 rounded-2xl bg-brand-purple-50 p-8 text-center">
          <h3 className="text-xl font-bold text-brand-purple-700">
            Ready to experience Karachi&apos;s best beauty services?
          </h3>
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/find-parlour"
              className="rounded-xl bg-brand-magenta-500 px-8 py-3 font-semibold text-white hover:bg-brand-magenta-600"
            >
              Find a Parlour
            </Link>
            <a
              href={authWebUrl("/register")}
              className="rounded-xl border border-brand-purple-500 px-8 py-3 font-semibold text-brand-purple-600 hover:bg-brand-purple-50"
            >
              Create Free Account
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
