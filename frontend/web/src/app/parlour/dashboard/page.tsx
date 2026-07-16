"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DollarSign, Calendar, Users, Star } from "lucide-react";
import { dashboardApi } from "@/lib/api-client";
import { StatCard } from "@/components/parlour/dashboard/StatCard";
import { ScheduleTimeline } from "@/components/parlour/dashboard/ScheduleTimeline";
import { QuickAccessConsole } from "@/components/parlour/dashboard/QuickAccessConsole";
import { StaffOnDutyCard } from "@/components/parlour/dashboard/StaffOnDutyCard";
import { Switch } from "@/components/ui/switch";
import { PageLoader } from "@/components/shared/LoadingSpinner";
import { formatDate } from "@/lib/utils";
import type { DashboardStats, Booking, Staff } from "@/types/parlour";

// ── Mock data fallback ─────────────────────────────────────────────────────────
const MOCK_STATS: DashboardStats = {
  monthlyEarnings: 145200, earningsChange: 12,
  sittingsCompleted: 48, upcomingToday: 6,
  nextSlotTime: "02:00 PM", overallRating: 4.9, totalReviews: 240,
};

const MOCK_BOOKINGS: Booking[] = [
  { id: "1", bookingRef: "PG-8924", clientId: "c1", clientName: "Nida Khan", salonId: "s1",
    stylistName: "Stylist Sana", slotTime: new Date().toISOString().replace(/T.*/, "T12:00:00"),
    status: "CONFIRMED", subtotal: 2800, serviceFee: 150, discount: 0, total: 2950,
    serviceNames: ["Premium Keratin Therapy"], createdAt: new Date().toISOString() },
  { id: "2", bookingRef: "PG-8925", clientId: "c2", clientName: "Ayesha Zaid", salonId: "s1",
    stylistName: "Senior Zara", slotTime: new Date().toISOString().replace(/T.*/, "T13:30:00"),
    status: "AWAITING_SLOT", subtotal: 5000, serviceFee: 150, discount: 0, total: 5150,
    serviceNames: ["Bridal Makeup Trial"], createdAt: new Date().toISOString() },
  { id: "3", bookingRef: "PG-8926", clientId: "c3", clientName: "Maham Ali", salonId: "s1",
    stylistName: "Stylist Hiba", slotTime: new Date().toISOString().replace(/T.*/, "T14:00:00"),
    status: "PENDING", subtotal: 3500, serviceFee: 150, discount: 0, total: 3650,
    serviceNames: ["Deep Cleansing Hydra Facial"], createdAt: new Date().toISOString() },
];

const MOCK_STAFF: Staff[] = [
  { id: "1", salonId: "s1", name: "Sana", title: "Lead Stylist", status: "OCCUPIED" },
  { id: "2", salonId: "s1", name: "Hiba", title: "Esthetician", status: "AVAILABLE" },
  { id: "3", salonId: "s1", name: "Zara", title: "Senior Artist", status: "OCCUPIED" },
  { id: "4", salonId: "s1", name: "Ali", title: "Nail Tech", status: "AVAILABLE" },
];

export default function DashboardPage() {
  const qc = useQueryClient();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["dashboard-stats"],
    queryFn: () => dashboardApi.getStats().then((r) => r.data),
    placeholderData: MOCK_STATS,
  });

  const { data: schedule } = useQuery<Booking[]>({
    queryKey: ["today-schedule"],
    queryFn: () => dashboardApi.getTodaySchedule().then((r) => r.data),
    placeholderData: MOCK_BOOKINGS,
    refetchInterval: 30_000,
  });

  const toggleAccepting = useMutation({
    mutationFn: (v: boolean) => dashboardApi.updateAcceptingBookings(v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dashboard-stats"] }),
  });

  if (statsLoading && !stats) return <PageLoader />;

  const s = stats ?? MOCK_STATS;

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-purple-700 to-brand-purple-600 px-8 py-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Welcome Back, Zara Signature Salon!</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/70">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(new Date())}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-2.5">
            <span className="text-sm font-semibold">Accepting Live Bookings</span>
            <Switch
              checked={true}
              onCheckedChange={(v) => toggleAccepting.mutate(v)}
              className="data-[state=checked]:bg-green-500"
            />
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          icon={DollarSign} iconBg="bg-pink-100 text-pink-600"
          label="Monthly Earnings" value={s.monthlyEarnings} isCurrency
          subtitle={`${s.earningsChange}% up compared to last month`}
          badge={{ text: `+${s.earningsChange}%`, positive: true }}
        />
        <StatCard
          icon={Calendar} iconBg="bg-brand-purple-100 text-brand-purple-600"
          label="Sittings Completed" value={`${s.sittingsCompleted} Bookings`}
          subtitle="Fully updated"
          badge={{ text: "Stable" }}
        />
        <StatCard
          icon={Users} iconBg="bg-orange-100 text-orange-600"
          label="Upcoming Bookings Today" value={`${s.upcomingToday} Active Clients`}
          subtitle={`Next slot at ${s.nextSlotTime ?? "—"}`}
        />
        <StatCard
          icon={Star} iconBg="bg-yellow-100 text-yellow-600"
          label="Overall Rating" value={`★ ${s.overallRating}`}
          subtitle={`From ${s.totalReviews} user verified ratings`}
        />
      </div>

      {/* Today's schedule */}
      <div className="rounded-2xl border bg-white p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">Today&apos;s Appointment Schedule Flow</h2>
          <button className="text-sm font-semibold text-brand-magenta-500 hover:underline">
            View Full Calendar →
          </button>
        </div>
        <ScheduleTimeline bookings={schedule ?? MOCK_BOOKINGS} />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <QuickAccessConsole />

        {/* Active staff on duty */}
        <div className="rounded-2xl border bg-white p-6">
          <h2 className="mb-4 text-xs font-bold uppercase tracking-widest text-gray-500">Active Staff on Duty</h2>
          <div className="grid grid-cols-2 gap-3">
            {MOCK_STAFF.map((staff) => <StaffOnDutyCard key={staff.id} staff={staff} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
