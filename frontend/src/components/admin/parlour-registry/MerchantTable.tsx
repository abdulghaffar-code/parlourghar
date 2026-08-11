"use client";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useSuspendMerchant, useReleaseFlagMerchant } from "@/hooks/useMerchants";
import { formatDate, getInitials, cn } from "@/lib/utils";
import { Eye, Ban, CheckCircle, MapPin, Users } from "lucide-react";

interface Salon {
  id: string;
  name: string;
  area: string;
  status: string;
  staffCount: number;
  createdAt: string;
  onboardingStatus: string;
}

export function MerchantTable({
  salons,
  onView,
}: {
  salons: Salon[];
  onView: (id: string) => void;
}) {
  const suspend = useSuspendMerchant();
  const release = useReleaseFlagMerchant();

  return (
    <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50/60 text-xs text-gray-400">
              <th className="py-3.5 pl-6 pr-3 text-left font-semibold">Parlour</th>
              <th className="py-3.5 px-3 text-left font-semibold">District Zone</th>
              <th className="py-3.5 px-3 text-left font-semibold">Staff</th>
              <th className="py-3.5 px-3 text-left font-semibold">Status</th>
              <th className="py-3.5 px-3 text-left font-semibold">Joined</th>
              <th className="py-3.5 pl-3 pr-6 text-left font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {salons.map((s) => (
              <tr
                key={s.id}
                onClick={() => onView(s.id)}
                className="group cursor-pointer transition-colors hover:bg-brand-purple-50/40"
              >
                <td className="py-3.5 pl-6 pr-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple-600 to-brand-magenta-500 text-xs font-extrabold text-white shadow-sm">
                      {getInitials(s.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900 transition-colors group-hover:text-brand-purple-700">{s.name}</p>
                      <p className="font-mono text-[11px] text-gray-300">{s.id.slice(-8)}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-3 text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-gray-300" /> {s.area || "—"}
                  </span>
                </td>
                <td className="py-3.5 px-3 text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3 text-gray-300" /> {s.staffCount}
                  </span>
                </td>
                <td className="py-3.5 px-3"><StatusBadge status={s.status as any} /></td>
                <td className="py-3.5 px-3 text-xs text-gray-400">{formatDate(s.createdAt)}</td>
                <td className="py-3.5 pl-3 pr-6" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onView(s.id)}
                      className="gap-1.5"
                    >
                      <Eye className="h-3 w-3" /> View Details
                    </Button>
                    {s.status === "ACTIVE" ? (
                      <button
                        onClick={() => suspend.mutate(s.id)}
                        disabled={suspend.isPending}
                        className={cn(
                          "flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 ring-1 ring-inset ring-red-100 transition-colors hover:bg-red-100",
                          suspend.isPending && "opacity-60"
                        )}
                      >
                        <Ban className="h-3 w-3" /> Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => release.mutate(s.id)}
                        disabled={release.isPending}
                        className={cn(
                          "flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-100 transition-colors hover:bg-emerald-100",
                          release.isPending && "opacity-60"
                        )}
                      >
                        <CheckCircle className="h-3 w-3" /> {s.status === "SUSPENDED" ? "Release" : "Release Flag"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
