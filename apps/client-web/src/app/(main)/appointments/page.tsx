"use client";
import Link from "next/link";
import Image from "next/image";
import { CalendarDays } from "lucide-react";
import { AppointmentCard } from "@/components/booking/AppointmentCard";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { useMyBookings } from "@/hooks/useBookings";
import { useAuthStore } from "@/store/authStore";
import { MOCK_BOOKINGS } from "@/lib/mock-data";
import { authWebUrl } from "@/lib/auth-redirect";

export default function AppointmentsPage() {
  const { isAuthenticated } = useAuthStore();
  const { data: bookings, isLoading, isError } = useMyBookings();

  const displayBookings = bookings ?? (isError ? MOCK_BOOKINGS : null);

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <CalendarDays className="h-12 w-12 text-brand-purple-300" />
        <h2 className="text-xl font-bold text-gray-900">Sign in to view your appointments</h2>
        <a
          href={authWebUrl("/login", "/appointments")}
          className="rounded-xl bg-brand-magenta-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
        >
          Sign In
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Appointments</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your upcoming beauty treatments and salon visits.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Bookings list */}
          <div className="lg:col-span-2 space-y-5">
            {isLoading ? (
              <LoadingSpinner label="Loading your appointments…" />
            ) : displayBookings && displayBookings.length > 0 ? (
              displayBookings.map((booking) => (
                <AppointmentCard key={booking.id} booking={booking} />
              ))
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="No appointments yet"
                description="Book a beauty service to see your appointments here."
                action={
                  <Link
                    href="/find-parlour"
                    className="rounded-xl bg-brand-magenta-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-magenta-600"
                  >
                    Browse Salons
                  </Link>
                }
              />
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* CTA card */}
            <div className="rounded-2xl border bg-white p-5">
              <p className="font-semibold text-gray-900">Need another service?</p>
              <p className="mt-1 text-sm text-gray-500">
                Explore top-rated salons near you and book your next pamper session in
                seconds.
              </p>
              <Link
                href="/find-parlour"
                className="mt-4 block w-full rounded-xl bg-brand-magenta-500 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-magenta-600"
              >
                Browse Salons
              </Link>
            </div>

            {/* Promo card */}
            <div className="relative overflow-hidden rounded-2xl">
              <Image
                src="https://images.unsplash.com/photo-1470259078422-826894b933aa?w=400&q=80"
                alt="Weekend offer"
                width={400}
                height={200}
                className="w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-0 left-0 p-4">
                <span className="mb-1 inline-block rounded bg-brand-magenta-500 px-2 py-0.5 text-xs font-bold text-white">
                  LIMITED OFFER
                </span>
                <p className="font-bold text-white">Weekend Glow Package</p>
                <p className="text-xs text-white/80">
                  Flat 20% Off on all Zara Signature Services.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
