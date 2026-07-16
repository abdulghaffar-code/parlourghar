"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CommissionModal } from "./CommissionModal";
import { useSuspendMerchant, useReleaseFlagMerchant, useFlagMerchant } from "@/hooks/useMerchants";
import { formatDate } from "@/lib/utils";
import { Settings2, Ban, CheckCircle, Flag } from "lucide-react";

interface Salon {
  id: string;
  name: string;
  area: string;
  status: string;
  commissionRate: number;
  staffCount: number;
  createdAt: string;
  onboardingStatus: string;
}

export function MerchantTable({ salons }: { salons: Salon[] }) {
  const [commissionTarget, setCommissionTarget] = useState<Salon | null>(null);
  const suspend = useSuspendMerchant();
  const release = useReleaseFlagMerchant();
  const flag = useFlagMerchant();

  return (
    <>
      {commissionTarget && (
        <CommissionModal
          salonId={commissionTarget.id}
          salonName={commissionTarget.name}
          currentRate={commissionTarget.commissionRate}
          onClose={() => setCommissionTarget(null)}
        />
      )}
      <div className="overflow-x-auto rounded-2xl border bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50 text-xs text-gray-500">
              <th className="py-3 pl-6 pr-3 text-left font-medium">Parlour</th>
              <th className="py-3 px-3 text-left font-medium">District Zone</th>
              <th className="py-3 px-3 text-left font-medium">Staff</th>
              <th className="py-3 px-3 text-left font-medium">Commission</th>
              <th className="py-3 px-3 text-left font-medium">Status</th>
              <th className="py-3 px-3 text-left font-medium">Joined</th>
              <th className="py-3 pl-3 pr-6 text-left font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {salons.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50/50">
                <td className="py-3 pl-6 pr-3">
                  <p className="font-semibold text-gray-900">{s.name}</p>
                  <p className="text-xs text-gray-400 font-mono">{s.id.slice(-8)}</p>
                </td>
                <td className="py-3 px-3 text-gray-600">{s.area || "—"}</td>
                <td className="py-3 px-3 text-gray-600">{s.staffCount}</td>
                <td className="py-3 px-3 font-semibold text-brand-purple-700">{s.commissionRate}%</td>
                <td className="py-3 px-3"><StatusBadge status={s.status as any} /></td>
                <td className="py-3 px-3 text-xs text-gray-400">{formatDate(s.createdAt)}</td>
                <td className="py-3 pl-3 pr-6">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCommissionTarget(s)}
                      className="flex items-center gap-1 rounded-lg bg-brand-purple-50 px-2.5 py-1.5 text-xs font-medium text-brand-purple-700 hover:bg-brand-purple-100"
                    >
                      <Settings2 className="h-3 w-3" /> Configure
                    </button>
                    {s.status === "ACTIVE" ? (
                      <button
                        onClick={() => suspend.mutate(s.id)}
                        disabled={suspend.isPending}
                        className="flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
                      >
                        <Ban className="h-3 w-3" /> Suspend
                      </button>
                    ) : s.status === "SUSPENDED" ? (
                      <button
                        onClick={() => release.mutate(s.id)}
                        disabled={release.isPending}
                        className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle className="h-3 w-3" /> Release
                      </button>
                    ) : (
                      <button
                        onClick={() => release.mutate(s.id)}
                        disabled={release.isPending}
                        className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle className="h-3 w-3" /> Release Flag
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
