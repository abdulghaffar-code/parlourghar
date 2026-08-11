"use client";
import { useMerchantDetail } from "@/hooks/useMerchants";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { formatDateTime } from "@/lib/utils";
import {
  X, Building2, MapPin, Users, CalendarDays, ClipboardList, Phone, Mail,
  User, Sparkles, Star,
} from "lucide-react";

interface Props {
  salonId: string;
  onClose: () => void;
}

export function ParlourDetailDrawer({ salonId, onClose }: Props) {
  const { data, isLoading } = useMerchantDetail(salonId);

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl animate-in slide-in-from-right">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#F6D6DB]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-white">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-gray-900">{data?.salon?.name ?? "Parlour Details"}</h2>
              <p className="flex items-center gap-1 text-xs text-gray-400">
                <MapPin className="h-3 w-3" /> {data?.salon?.area ?? ""}
                {data?.salon?.address ? ` · ${data.salon.address}` : ""}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {isLoading || !data ? (
          <div className="flex flex-1 items-center justify-center"><PageSpinner /></div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Snapshot stats */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border bg-[#FBF4F1] p-4">
                <CalendarDays className="h-4 w-4 text-brand-purple-600" />
                <p className="mt-2 text-2xl font-bold text-gray-900">{data.today.orderCount}</p>
                <p className="text-xs text-gray-400">Orders Today</p>
              </div>
              <div className="rounded-2xl border bg-[#FBF4F1] p-4">
                <Users className="h-4 w-4 text-emerald-600" />
                <p className="mt-2 text-2xl font-bold text-gray-900">{data.today.clients.length}</p>
                <p className="text-xs text-gray-400">Clients Today</p>
              </div>
              <div className="rounded-2xl border bg-[#FBF4F1] p-4">
                <ClipboardList className="h-4 w-4 text-amber-600" />
                <p className="mt-2 text-2xl font-bold text-gray-900">{data.salon.totalBookings}</p>
                <p className="text-xs text-gray-400">All-Time Bookings</p>
              </div>
              <div className="rounded-2xl border bg-[#FBF4F1] p-4">
                <Star className="h-4 w-4 text-pink-600" />
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {data.salon.totalReviewsCount}
                </p>
                <p className="text-xs text-gray-400">Reviews</p>
              </div>
            </div>

            {/* Ownership / contact */}
            <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                <User className="h-4 w-4 text-brand-purple-600" /> Owner &amp; Contact
              </h3>
              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-400">Owner</p>
                  <p className="font-medium text-gray-800">{data.salon.owner?.name ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Status</p>
                  <StatusBadge status={data.salon.status as any} />
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-gray-700">{data.salon.owner?.phone ?? "—"}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-gray-700">{data.salon.owner?.email ?? "—"}</span>
                </div>
              </div>
              <p className="mt-3 text-xs text-gray-400">
                <Sparkles className="mr-1 inline h-3 w-3 text-amber-400" />
                Joined {formatDateTime(data.salon.createdAt)}
              </p>
            </div>

            {/* Today's clients */}
            <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                <Users className="h-4 w-4 text-emerald-600" /> Clients Who Ordered Today
              </h3>
              {data.today.clients.length === 0 ? (
                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-400">
                  No orders placed today yet.
                </p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {data.today.clients.map((c: any) => (
                    <li key={c.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{c.name}</p>
                        <p className="text-xs text-gray-400">{c.phone ?? c.email}</p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                        {c.area ?? "Karachi"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Service breakdown */}
            <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                <ClipboardList className="h-4 w-4 text-amber-600" /> Today's Service Breakdown
              </h3>
              {data.today.serviceBreakdown.length === 0 ? (
                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-400">
                  No services booked today.
                </p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {data.today.serviceBreakdown.map((s: any) => (
                    <li key={s.name} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{s.name}</p>
                        <p className="text-xs text-gray-400">{s.category}</p>
                      </div>
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                        {s.count}×
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Today's bookings detail */}
            <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                <CalendarDays className="h-4 w-4 text-brand-purple-600" /> Today's Orders
              </h3>
              {data.today.bookings.length === 0 ? (
                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-400">
                  No bookings recorded today.
                </p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {data.today.bookings.map((b: any) => (
                    <li key={b.id} className="py-3">
                      <div className="flex items-center justify-between">
                        <p className="font-mono text-xs font-semibold text-gray-500">{b.bookingRef}</p>
                        <StatusBadge status={b.status as any} />
                      </div>
                      <p className="mt-1 text-sm font-medium text-gray-800">{b.client.name}</p>
                      <p className="text-xs text-gray-400">{formatDateTime(b.slotTime)}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {b.services.map((sv: any) => (
                          <span key={sv.id} className="rounded-full bg-brand-purple-50 px-2 py-0.5 text-[11px] font-medium text-brand-purple-700">
                            {sv.name}
                          </span>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
