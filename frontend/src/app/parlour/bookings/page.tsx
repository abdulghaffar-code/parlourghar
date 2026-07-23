"use client";
import { useState } from "react";
import { Search, Plus } from "lucide-react";
import { useMerchantBookings, useUpdateBookingStatus } from "@/hooks/useMerchantBookings";
import { cn, formatTime, formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BookingStatus } from "@/types";
import type { Booking } from "@/types/parlour";

// Mock fallback
const MOCK: Booking[] = [
  { id: "1", bookingRef: "PG-8924", clientId: "c1", clientName: "Alizeh Shah", clientPhone: "+923xxxxxxxxx",
    salonId: "s1", stylistName: "Sana (Lead Stylist)", slotTime: new Date().toISOString().replace(/T.*/, "T14:00:00Z"),
    status: "CONFIRMED", subtotal: 8500, serviceFee: 0, discount: 0, total: 9605,
    serviceNames: ["Bridal Rajasthani Mehendi"], notes: "Wants premium natural organic henna formulas", createdAt: new Date().toISOString() },
  { id: "2", bookingRef: "PG-8925", clientId: "c2", clientName: "Mahnoor Baloch", clientPhone: "+923xxxxxxxxx",
    salonId: "s1", stylistName: "Zara (Senior Esthetician)", slotTime: new Date().toISOString().replace(/T.*/, "T11:00:00Z"),
    status: "PENDING", subtotal: 5000, serviceFee: 0, discount: 0, total: 5650,
    serviceNames: ["Advanced Microdermabrasion Glow Facial"], createdAt: new Date().toISOString() },
  { id: "3", bookingRef: "PG-8922", clientId: "c3", clientName: "Sania Mirza", clientPhone: "+923xxxxxxxxx",
    salonId: "s1", slotTime: new Date(Date.now()-86400000).toISOString(),
    status: "COMPLETED", subtotal: 6780, serviceFee: 0, discount: 0, total: 6780,
    serviceNames: ["Keratin Deep Hair Therapy"], createdAt: new Date().toISOString() },
];

const STATUS_BORDER: Record<string, string> = {
  CONFIRMED: "border-green-400", PENDING: "border-amber-400",
  COMPLETED: "border-blue-300", CANCELLED: "border-gray-200", AWAITING_SLOT: "border-brand-purple-300",
};

function BookingCard({ booking, onStatusChange }: { booking: Booking; onStatusChange: (id: string, s: BookingStatus) => void }) {
  const border = STATUS_BORDER[booking.status] ?? "border-gray-200";
  return (
    <div className={cn("rounded-2xl border-2 bg-white p-5", border)}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs text-gray-400">ID: {booking.bookingRef} · {new Date(booking.slotTime).toLocaleDateString("en-PK", { month: "short", day: "numeric", year: "numeric" })}</p>
          <h3 className="text-lg font-bold text-gray-900 mt-0.5">{booking.clientName}</h3>
          <p className="text-sm text-brand-purple-600">✓ {booking.clientPhone}</p>
        </div>
        <Badge variant={booking.status.toLowerCase() as "confirmed" | "pending" | "completed" | "cancelled"}>
          {booking.status.replace("_", " ")}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm mb-3">
        <div>
          <p className="text-[10px] uppercase font-semibold text-gray-400 mb-0.5">SERVICE</p>
          <p className="font-semibold text-gray-800">{booking.serviceNames?.[0]}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase font-semibold text-gray-400 mb-0.5">SLOT &amp; ARTIST</p>
          <p className="font-medium text-gray-700">{formatTime(booking.slotTime)}</p>
          {booking.stylistName && <p className="text-xs text-gray-500">Artist: {booking.stylistName}</p>}
        </div>
      </div>

      <div className="mb-3 text-sm">
        <p className="text-[10px] uppercase font-semibold text-gray-400 mb-0.5">PRICE BREAKDOWN</p>
        <div className="flex items-center justify-between">
          <span className="text-gray-500">PKR {booking.subtotal.toLocaleString()} + 13% SST</span>
          <span className="font-bold text-brand-magenta-500">PKR {booking.total.toLocaleString()}</span>
        </div>
      </div>

      {booking.notes && (
        <div className="mb-3 rounded-xl bg-gray-50 px-3 py-2 text-xs italic text-gray-600">
          Notes: &ldquo;{booking.notes}&rdquo;
        </div>
      )}

      <div className="flex gap-2">
        {booking.status === "CONFIRMED" && <>
          <Button variant="outline" size="sm" className="flex-1">Reschedule</Button>
          <Button variant="default" size="sm" className="flex-1 bg-green-600 hover:bg-green-700 text-white" onClick={() => onStatusChange(booking.id, "COMPLETED")}>Mark as Arrived</Button>
        </>}
        {booking.status === "PENDING" && <>
          <Button variant="outline" size="sm" className="flex-1">Reschedule</Button>
          <Button variant="magenta" size="sm" className="flex-1" onClick={() => onStatusChange(booking.id, "CONFIRMED")}>Confirm Spot</Button>
        </>}
        {booking.status === "COMPLETED" && (
          <Button variant="secondary" size="sm" className="w-full">🧾 View Receipt</Button>
        )}
      </div>
    </div>
  );
}

export default function BookingsPage() {
  const [filter, setFilter] = useState<string>("ALL");
  const { data: bookings } = useMerchantBookings();
  const updateStatus = useUpdateBookingStatus();
  const list = (bookings as Booking[] | undefined) ?? MOCK;
  const filtered = filter === "ALL" ? list : list.filter((b) => b.status === filter);

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-brand-purple-700">Appointment Reservations Hub</h1>

      <div className="mb-5 flex items-center gap-3">
        <div className="flex flex-1 items-center gap-2 rounded-xl border bg-white px-4 py-2.5 max-w-md">
          <Search className="h-4 w-4 text-gray-400" />
          <input placeholder="Filter by Client Name or Booking ID..." className="flex-1 text-sm focus:outline-none" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border bg-white px-4 py-2.5 text-sm">
          <option value="ALL">All Status Types</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PENDING">Pending Approval</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((b) => (
          <BookingCard key={b.id} booking={b} onStatusChange={(id, s) => updateStatus.mutate({ id, status: s })} />
        ))}

        {/* Quick Booking slot */}
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-white p-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border-2 border-gray-300 text-gray-400">
            <Plus className="h-6 w-6" />
          </div>
          <p className="font-semibold text-gray-600">Quick Booking</p>
          <p className="text-sm text-gray-400">Create a manual entry for a walk-in client.</p>
        </div>
      </div>
    </div>
  );
}
