"use client";
import Link from "next/link";
import Image from "next/image";
import { CalendarDays, Navigation, ChevronRight } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { formatDate, formatTime, formatPrice } from "@/lib/utils";
import { useCancelBooking } from "@/hooks/useBookings";
import type { Booking } from "@/types";

export function AppointmentCard({ booking }: { booking: Booking }) {
  const { mutate: cancel, isPending } = useCancelBooking();

  const isConfirmed = booking.status === "CONFIRMED";
  const isAwaiting = booking.status === "AWAITING_SLOT";

  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
      {/* Header */}
      <div className="flex flex-col gap-2 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-purple-100">
            <CalendarDays className="h-5 w-5 text-brand-purple-600" />
          </div>
          <span className="text-xs font-semibold text-gray-500">
            BOOKING ID: {booking.bookingRef}
          </span>
          <StatusBadge status={booking.status} />
        </div>
        <div className="text-right">
          <p className="text-sm font-bold text-brand-magenta-500">
            {formatDate(booking.slotTime)}
          </p>
          <p className="text-xs text-gray-500">{formatTime(booking.slotTime)}</p>
        </div>
      </div>

      {/* Body */}
      <div className="px-5 py-4">
        <p className="font-bold text-gray-900">{booking.salon.name}</p>
        <p className="text-sm text-gray-500">{booking.salon.address}</p>

        {isConfirmed && booking.stylist && (
          <div className="mt-4 flex items-center gap-4 rounded-xl bg-gray-50 p-4">
            <div className="shrink-0">
              {booking.stylist.avatarUrl ? (
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-brand-purple-200">
                  <Image
                    src={booking.stylist.avatarUrl}
                    alt={booking.stylist.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-purple-100 text-brand-purple-700 font-bold">
                  {booking.stylist.name.charAt(0)}
                </div>
              )}
            </div>
            <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-1">
              <div>
                <p className="text-xs text-gray-500">Assigned Stylist</p>
                <p className="font-semibold text-gray-900">{booking.stylist.name}</p>
                <p className="text-xs font-medium text-brand-purple-600">
                  {booking.stylist.title}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Service Details</p>
                <p className="text-sm font-medium text-gray-800">
                  {booking.services.map((s) => s.name).join(" + ")}
                </p>
              </div>
            </div>
          </div>
        )}

        {isAwaiting && (
          <div className="mt-4 flex items-center justify-between rounded-xl bg-gray-50 p-4">
            <p className="text-sm text-gray-500">
              Total Value:{" "}
              <span className="font-bold text-brand-purple-600">
                {formatPrice(booking.priceBreakdown.total)}
              </span>
            </p>
            <p className="text-sm text-gray-500">
              Waiting for salon to verify availability for selected slot.
            </p>
            <Link
              href={`/salon/${booking.salon.slug}`}
              className="flex items-center gap-1 text-sm font-semibold text-brand-magenta-500 hover:underline"
            >
              View Details <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={() => cancel(booking.id)}
            disabled={isPending || booking.status === "CANCELLED"}
            className="rounded-xl border border-brand-magenta-400 px-4 py-2 text-sm font-semibold text-brand-magenta-500 transition-colors hover:bg-brand-magenta-50 disabled:opacity-50"
          >
            {isPending ? "Cancelling…" : "Cancel Booking"}
          </button>

          <Link
            href={`https://www.google.com/maps/search/?api=1&query=${booking.salon.name}+Karachi`}
            target="_blank"
            className="flex items-center gap-1.5 rounded-xl bg-brand-purple-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-purple-700"
          >
            <Navigation className="h-4 w-4" />
            Directions to Salon
          </Link>
        </div>
      </div>
    </div>
  );
}
