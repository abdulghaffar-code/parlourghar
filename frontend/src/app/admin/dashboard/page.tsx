"use client";
import dynamic from "next/dynamic";
import { CalendarCheck, Building2, Clock, Users } from "lucide-react";
import { StatCard } from "@/components/admin/dashboard/StatCard";
import { TopLocationsCard } from "@/components/admin/dashboard/TopLocationsCard";
import { ActivityLogTable } from "@/components/admin/dashboard/ActivityLogTable";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { useAdminStats, useWeeklyVelocity, useTopLocations, useRecentEvents } from "@/hooks/useAdminStats";

// recharts is heavy — keep it out of the initial admin dashboard bundle.
const BookingVelocityChart = dynamic(
  () => import("@/components/admin/dashboard/BookingVelocityChart").then((m) => m.BookingVelocityChart),
  { ssr: false, loading: () => <div className="h-[244px] rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]" /> }
);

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
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Platform Overview</h1>
        <p className="mt-1 text-sm text-gray-500">Real-time marketplace intelligence dashboard</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Total Bookings"
          value={s.totalBookings ?? 0}
          subtitle="All-time platform bookings"
          icon={CalendarCheck}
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
          iconColor="text-pink-600"
          iconBg="bg-pink-50"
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
