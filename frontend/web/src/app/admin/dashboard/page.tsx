"use client";
import { BarChart2, Building2, Clock, Users } from "lucide-react";
import { StatCard } from "@/components/admin/dashboard/StatCard";
import { BookingVelocityChart } from "@/components/admin/dashboard/BookingVelocityChart";
import { TopLocationsCard } from "@/components/admin/dashboard/TopLocationsCard";
import { ActivityLogTable } from "@/components/admin/dashboard/ActivityLogTable";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { useAdminStats, useWeeklyVelocity, useTopLocations, useRecentEvents } from "@/hooks/useAdminStats";

export default function DashboardPage() {
  const stats = useAdminStats();
  const velocity = useWeeklyVelocity();
  const locations = useTopLocations();
  const events = useRecentEvents();

  if (stats.isLoading) return <PageSpinner />;

  const s = stats.data ?? {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Platform Overview</h1>
        <p className="text-sm text-gray-500">Real-time marketplace intelligence dashboard</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Platform Gross Volume"
          value={`PKR ${(s.grossVolume ?? 0).toLocaleString()}`}
          subtitle="All-time bookings revenue"
          icon={BarChart2}
          iconColor="text-brand-purple-600"
          iconBg="bg-brand-purple-50"
        />
        <StatCard
          title="Total Active Parlours"
          value={s.activeParlours ?? 0}
          subtitle="Verified & onboarded"
          icon={Building2}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50"
        />
        <StatCard
          title="Live Onboarding Queue"
          value={s.onboardingQueue ?? 0}
          subtitle="Pending review"
          icon={Clock}
          iconColor="text-amber-600"
          iconBg="bg-amber-50"
          alert
          alertCount={s.onboardingQueue}
        />
        <StatCard
          title="Account Active Users"
          value={s.activeUsers ?? 0}
          subtitle="Registered clients"
          icon={Users}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BookingVelocityChart data={velocity.data ?? []} />
        </div>
        <TopLocationsCard locations={locations.data ?? []} />
      </div>

      {/* Activity log */}
      <ActivityLogTable entries={events.data ?? []} />
    </div>
  );
}
