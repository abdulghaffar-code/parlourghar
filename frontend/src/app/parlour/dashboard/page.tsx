"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { DollarSign, Calendar, Users, Star, ArrowRight, Sparkles, TriangleAlert } from "lucide-react";
import { dashboardApi, staffApi, servicesApi } from "@/lib/api-client";
import { StatCard } from "@/components/parlour/dashboard/StatCard";
import { ScheduleTimeline } from "@/components/parlour/dashboard/ScheduleTimeline";
import { QuickAccessConsole } from "@/components/parlour/dashboard/QuickAccessConsole";
import { StaffOnDutyCard } from "@/components/parlour/dashboard/StaffOnDutyCard";
import { Switch } from "@/components/ui/switch";
import { cn, formatDate, formatTime } from "@/lib/utils";
import type { DashboardStats, Booking, Staff, ParlourService } from "@/types/parlour";

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-gray-200/70", className)} />;
}

export default function DashboardPage() {
  const qc = useQueryClient();

  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ["dashboard-stats"],
    queryFn: () => dashboardApi.getStats().then((r) => r.data),
  });

  const { data: schedule } = useQuery<Booking[]>({
    queryKey: ["today-schedule"],
    queryFn: () => dashboardApi.getTodaySchedule().then((r) => r.data),
    refetchInterval: 30_000,
  });

  const { data: staff } = useQuery<Staff[]>({
    queryKey: ["staff"],
    queryFn: () => staffApi.list().then((r) => r.data),
  });

  const { data: services } = useQuery<ParlourService[]>({
    queryKey: ["services"],
    queryFn: () => servicesApi.list().then((r) => r.data),
  });

  const toggleAccepting = useMutation({
    mutationFn: (v: boolean) => dashboardApi.updateAcceptingBookings(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dashboard-stats"] }),
  });

  const s = stats;
  const scheduleList = schedule ?? [];
  const staffList = staff ?? [];
  const hasNoServices = services !== undefined && services.length === 0;
  const changeText = (s?.earningsChange ?? 0) > 0 ? "up" : (s?.earningsChange ?? 0) < 0 ? "down" : "no change";
  const changeAbs = Math.abs(s?.earningsChange ?? 0);

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-purple-700 to-brand-purple-600 px-6 py-6 text-white sm:px-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-semibold sm:text-2xl">
              {s?.ownerName ? `Welcome, ${s.ownerName}` : s?.salonName ? `Welcome, ${s.salonName}` : "Welcome!"}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/70">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(new Date())}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <span className="text-sm font-medium">Accepting Live Bookings</span>
            <Switch
              checked={s?.isAcceptingBookings ?? false}
              disabled={!s || toggleAccepting.isPending}
              onCheckedChange={(v) => toggleAccepting.mutate(v)}
              className="data-[state=checked]:bg-green-500"
            />
          </div>
        </div>
      </div>

      {/* Services reminder — a salon with zero services can't be booked by clients */}
      {hasNoServices && (
        <div className="relative overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <TriangleAlert className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-amber-800">You haven&apos;t added any services yet</p>
                <p className="mt-0.5 text-xs text-amber-700/80">
                  Clients can&apos;t book you until your service menu has at least one item. Add your first service to start receiving bookings.
                </p>
              </div>
            </div>
            <Link
              href="/parlour/services"
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple-600 to-brand-magenta-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-purple-600/20 transition-all hover:shadow-md hover:shadow-brand-purple-600/30"
            >
              <Sparkles className="h-4 w-4" /> Add Services
            </Link>
          </div>
        </div>
      )}

      {/* Stat cards */}
      {!s ? (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard
            icon={DollarSign} iconBg="bg-pink-100 text-pink-600"
            label="Monthly Earnings" value={s.monthlyEarnings} isCurrency
            subtitle={changeText === "no change" ? "No change vs last month" : `${changeAbs}% ${changeText} vs last month`}
            badge={{ text: changeText === "no change" ? "Stable" : `${changeAbs}%`, positive: changeText === "up" }}
          />
          <StatCard
            icon={Calendar} iconBg="bg-brand-purple-100 text-brand-purple-600"
            label="Sittings Completed" value={`${s.sittingsCompleted} Bookings`}
            subtitle="Completed this month"
            badge={{ text: "Stable" }}
          />
          <StatCard
            icon={Users} iconBg="bg-orange-100 text-orange-600"
            label="Upcoming Today" value={`${s.upcomingToday} Clients`}
            subtitle={`Next slot at ${s.nextSlotTime ? formatTime(s.nextSlotTime) : "—"}`}
          />
          <StatCard
            icon={Star} iconBg="bg-yellow-100 text-yellow-600"
            label="Overall Rating" value={s.overallRating.toFixed(1)}
            subtitle={`From ${s.totalReviews} verified ratings`}
          />
        </div>
      )}

      {/* Today's schedule */}
      <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display font-semibold text-gray-900">Today&apos;s Appointment Schedule</h2>
          <Link
            href="/parlour/bookings"
            className="flex items-center gap-1 text-sm font-semibold text-brand-magenta-500 hover:text-brand-magenta-600"
          >
            View All Bookings <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {schedule === undefined ? (
          <div className="space-y-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : (
          <ScheduleTimeline bookings={scheduleList} />
        )}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <QuickAccessConsole />

        {/* Active staff on duty */}
        <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6">
          <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-500">Active Staff on Duty</h2>
          {staff === undefined ? (
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : staffList.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {staffList.map((st) => <StaffOnDutyCard key={st.id} staff={st} />)}
            </div>
          ) : (
            <p className="text-sm text-gray-500 col-span-2">No active staff members found.</p>
          )}
        </div>
      </div>
    </div>
  );
}
