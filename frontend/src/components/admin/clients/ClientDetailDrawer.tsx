"use client";
import { useClientDetail } from "@/hooks/useClients";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { formatDateTime, formatDate } from "@/lib/utils";
import {
  X, User, Mail, Phone, MapPin, CalendarDays, Building2, ShieldCheck, ClipboardList, Star, Heart,
} from "lucide-react";

interface Props {
  clientId: string;
  onClose: () => void;
}

export function ClientDetailDrawer({ clientId, onClose }: Props) {
  const { data, isLoading } = useClientDetail(clientId);

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl animate-in slide-in-from-right">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#F6D6DB]/30 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-sm font-bold text-white">
              {data?.name?.charAt(0) ?? "C"}
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">{data?.name ?? "Client Profile"}</h2>
              <p className="text-xs text-gray-400">{data?.email ?? ""}</p>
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
                <ClipboardList className="h-4 w-4 text-brand-purple-600" />
                <p className="mt-2 text-2xl font-bold text-gray-900">{data.totalBookings}</p>
                <p className="text-xs text-gray-400">Bookings</p>
              </div>
              <div className="rounded-2xl border bg-[#FBF4F1] p-4">
                <Star className="h-4 w-4 text-pink-600" />
                <p className="mt-2 text-2xl font-bold text-gray-900">{data.totalReviews}</p>
                <p className="text-xs text-gray-400">Reviews</p>
              </div>
              <div className="rounded-2xl border bg-[#FBF4F1] p-4">
                <Heart className="h-4 w-4 text-red-500" />
                <p className="mt-2 text-2xl font-bold text-gray-900">{data.totalFavorites}</p>
                <p className="text-xs text-gray-400">Saved Salons</p>
              </div>
              <div className="rounded-2xl border bg-[#FBF4F1] p-4">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <p className="mt-2 text-2xl font-bold text-gray-900">{data.isEmailVerified ? "Yes" : "No"}</p>
                <p className="text-xs text-gray-400">Email Verified</p>
              </div>
            </div>

            {/* Contact details */}
            <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                <User className="h-4 w-4 text-brand-purple-600" /> Client Information
              </h3>
              <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-gray-700">{data.phone ?? "—"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-gray-700">{data.area ?? "—"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-gray-700">{data.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-gray-700">Joined {formatDate(data.createdAt)}</span>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs text-gray-400">Account standing:</span>
                <StatusBadge status={data.isSuspended ? "SUSPENDED" : "ACTIVE"} />
              </div>
            </div>

            {/* Order history */}
            <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                <Building2 className="h-4 w-4 text-amber-600" /> Order History
              </h3>
              {data.bookings.length === 0 ? (
                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-400">
                  This client has no bookings yet.
                </p>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {data.bookings.map((b: any) => (
                    <li key={b.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-gray-800">{b.salon.name}</p>
                        <StatusBadge status={b.status as any} />
                      </div>
                      <p className="text-xs text-gray-400">{b.salon.area} · {formatDateTime(b.slotTime)}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {b.services.map((sv: any) => (
                          <span key={sv.id} className="rounded-full bg-brand-purple-50 px-2 py-0.5 text-[11px] font-medium text-brand-purple-700">
                            {sv.name}
                          </span>
                        ))}
                        {b.services.length === 0 && (
                          <span className="text-[11px] text-gray-400">No services listed</span>
                        )}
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
