"use client";
import { useQuery } from "@tanstack/react-query";
import { financialsApi } from "@/lib/api-client";
import { BarChart2, TrendingUp, DollarSign, Percent } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function FinancialsPage() {
  const summary = useQuery({ queryKey: ["admin-financials-summary"], queryFn: () => financialsApi.getSummary().then((r) => r.data) });
  const commissions = useQuery({ queryKey: ["admin-financials-commissions"], queryFn: () => financialsApi.getCommissions().then((r) => r.data) });

  if (summary.isLoading) return <PageSpinner />;
  const s = summary.data ?? {};
  const rows = commissions.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Financials</h1>
        <p className="text-sm text-gray-500">Platform revenue overview &amp; commission analytics</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title="Total Bookings Revenue" value={formatCurrency(s.totalRevenue ?? 0)} icon={DollarSign} iconColor="text-emerald-600" iconBg="bg-emerald-50" />
        <StatCard title="Platform Commission Earned" value={formatCurrency(s.commissionEarned ?? 0)} icon={Percent} iconColor="text-brand-purple-600" iconBg="bg-brand-purple-50" />
        <StatCard title="This Month Revenue" value={formatCurrency(s.monthRevenue ?? 0)} icon={TrendingUp} iconColor="text-blue-600" iconBg="bg-blue-50" />
        <StatCard title="Avg Commission Rate" value={`${(s.avgCommission ?? 0).toFixed(1)}%`} icon={BarChart2} iconColor="text-amber-600" iconBg="bg-amber-50" />
      </div>

      <div className="rounded-2xl border bg-white">
        <div className="border-b px-6 py-4">
          <h3 className="text-sm font-semibold text-gray-700">Commission by Parlour</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-xs text-gray-500">
                <th className="py-3 pl-6 pr-3 text-left font-medium">Parlour</th>
                <th className="py-3 px-3 text-left font-medium">Area</th>
                <th className="py-3 px-3 text-left font-medium">Total Bookings</th>
                <th className="py-3 px-3 text-left font-medium">Total Revenue</th>
                <th className="py-3 px-3 text-left font-medium">Commission Rate</th>
                <th className="py-3 pl-3 pr-6 text-left font-medium">Commission Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map((r: any) => (
                <tr key={r.salonId} className="hover:bg-gray-50/50">
                  <td className="py-3 pl-6 pr-3 font-medium text-gray-900">{r.salonName}</td>
                  <td className="py-3 px-3 text-gray-500">{r.area}</td>
                  <td className="py-3 px-3 text-gray-700">{r.bookingCount}</td>
                  <td className="py-3 px-3 text-gray-700">{formatCurrency(r.totalRevenue)}</td>
                  <td className="py-3 px-3 font-semibold text-brand-purple-700">{r.commissionRate}%</td>
                  <td className="py-3 pl-3 pr-6 font-bold text-emerald-700">{formatCurrency(r.commissionEarned)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
