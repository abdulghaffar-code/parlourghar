"use client";
import { useEffect, useMemo, useState } from "react";
import { Bell, AlertTriangle, Clock, Phone, Save } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api-client";
import { usePlatformAlerts, useMarkAlertsRead, useEmergencyShutdown } from "@/hooks/usePayouts";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, timeAgo } from "@/lib/utils";
import { useToastStore } from "@/store/toastStore";
import type { PlatformAlert } from "@/types/parlour";

const ALERT_COLORS: Record<string, string> = {
  BOOKING:      "bg-brand-purple-500",
  PLATFORM:     "bg-gray-500",
  CANCELLATION: "bg-red-500",
};

// 0 = Sunday … 6 = Saturday (same convention as onboarding step 3)
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const TIMES = Array.from({ length: 25 }, (_, i) => {
  const h = Math.floor(i / 2) + 8;
  const m = i % 2 === 0 ? "00" : "30";
  if (h > 22) return null;
  const period = h < 12 ? "AM" : "PM";
  const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return { value: `${String(h).padStart(2, "0")}:${m}`, label: `${h12}:${m} ${period}` };
}).filter(Boolean) as { value: string; label: string }[];

interface HoursRow {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isOffDay: boolean;
}

const DEFAULT_HOURS: HoursRow[] = DAYS.map((_, dayOfWeek) => ({
  dayOfWeek,
  openTime: "10:00",
  closeTime: "20:00",
  isOffDay: dayOfWeek === 0,
}));

export default function SettingsPage() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [shutdownOn, setShutdownOn] = useState(false);

  const [contactNumber, setContactNumber] = useState("");
  const [hours, setHours] = useState<HoursRow[]>(DEFAULT_HOURS);
  const [loaded, setLoaded] = useState(false);

  // Load current business contact + weekly schedule from the dashboard API.
  const { data: settings } = useQuery({
    queryKey: ["merchant-settings"],
    queryFn: () => dashboardApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (!settings || loaded) return;
    setContactNumber(settings.contactNumber ?? "");
    if (Array.isArray(settings.workingHours) && settings.workingHours.length) {
      setHours(
        DAYS.map((_, dayOfWeek) => {
          const row = settings.workingHours.find((h: HoursRow) => h.dayOfWeek === dayOfWeek);
          return {
            dayOfWeek,
            openTime: row?.openTime ?? DEFAULT_HOURS[dayOfWeek].openTime,
            closeTime: row?.closeTime ?? DEFAULT_HOURS[dayOfWeek].closeTime,
            isOffDay: row?.isOffDay ?? dayOfWeek === 0,
          };
        })
      );
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const { data: alerts } = usePlatformAlerts();
  const updateSettings = useMutation({
    mutationFn: () =>
      dashboardApi.updateSettings({
        contactNumber,
        workingHours: hours,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["merchant-settings"] });
      pushToast({ variant: "success", title: "Settings saved", description: "Your contact & working hours have been updated." });
    },
    onError: () => {
      pushToast({ variant: "error", title: "Save failed", description: "Couldn't save your settings. Please try again." });
    },
  });

  const markRead = useMarkAlertsRead();
  const emergencyShutdown = useEmergencyShutdown();

  const alertList: PlatformAlert[] = (alerts as PlatformAlert[] | undefined) ?? [];

  function updateHours(idx: number, field: keyof Omit<HoursRow, "dayOfWeek">, value: string | boolean) {
    setHours((prev) => prev.map((h, i) => (i === idx ? { ...h, [field]: value } : h)));
  }

  const openDays = useMemo(() => hours.filter((h) => !h.isOffDay).length, [hours]);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-purple-700">Portal Settings</h1>
          <p className="text-sm text-gray-500">Configure your working schedule and business contact details.</p>
        </div>
        <Button
          variant="magenta"
          onClick={() => updateSettings.mutate()}
          disabled={updateSettings.isPending}
          className="gap-2"
        >
          <Save className="h-4 w-4" />
          {updateSettings.isPending ? "Saving…" : "Save All Changes"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left — settings forms */}
        <div className="lg:col-span-3 space-y-5">
          {/* Working Hours — per day */}
          <div className="rounded-2xl border bg-white p-6">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-5 w-5 text-brand-purple-600" />
              <h2 className="font-bold text-gray-900">Working Hours</h2>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Set your opening and closing time for each day of the week — {openDays} day{openDays === 1 ? "" : "s"} open.
            </p>

            <div className="space-y-2.5">
              {DAYS.map((day, idx) => (
                <div
                  key={day}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
                    hours[idx].isOffDay ? "border-gray-100 bg-gray-50/60" : "border-gray-200 bg-white"
                  )}
                >
                  <span className={cn("w-24 shrink-0 text-sm font-medium", idx === 0 ? "text-brand-magenta-600" : "text-gray-700")}>
                    {day}
                  </span>

                  {hours[idx].isOffDay ? (
                    <span className="flex-1 text-sm italic text-gray-400">Closed</span>
                  ) : (
                    <div className="flex flex-1 items-center gap-2">
                      <select
                        value={hours[idx].openTime}
                        onChange={(e) => updateHours(idx, "openTime", e.target.value)}
                        className="flex-1 rounded-lg border px-3 py-2 text-sm focus:border-brand-purple-400 focus:outline-none"
                      >
                        {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                      <span className="text-xs text-gray-400">to</span>
                      <select
                        value={hours[idx].closeTime}
                        onChange={(e) => updateHours(idx, "closeTime", e.target.value)}
                        className="flex-1 rounded-lg border px-3 py-2 text-sm focus:border-brand-purple-400 focus:outline-none"
                      >
                        {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </div>
                  )}

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-gray-500">Off Day</span>
                    <Switch
                      checked={hours[idx].isOffDay}
                      onCheckedChange={(v) => updateHours(idx, "isOffDay", v)}
                      className="data-[state=checked]:bg-gray-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Contact Information */}
          <div className="rounded-2xl border bg-white p-6">
            <div className="flex items-center gap-2 mb-4">
              <Phone className="h-5 w-5 text-brand-purple-600" />
              <h2 className="font-bold text-gray-900">Business Contact</h2>
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-gray-400">Primary Contact Number</Label>
              <Input
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="mt-1"
                placeholder="+92 3xx-xxxxxxx"
              />
              <p className="mt-1 text-xs text-gray-400">This number will be shown to clients on your listing.</p>
            </div>
          </div>

          {/* Emergency Shutdown */}
          <div className="rounded-2xl border-2 border-dashed border-red-300 bg-red-50 p-6">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <h2 className="font-bold text-red-700">Operational Emergency Shutdown</h2>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Use during emergency situations or strikes in Karachi to protect your staff and premises.
            </p>

            <div className="flex items-center justify-between rounded-xl bg-red-100 px-4 py-3">
              <div>
                <p className="font-bold text-red-800 text-sm">Instantly block booking intake online</p>
              </div>
              <Switch
                checked={shutdownOn}
                disabled={emergencyShutdown.isPending}
                onCheckedChange={(v) => {
                  setShutdownOn(v);
                  emergencyShutdown.mutate(v, { onError: () => setShutdownOn(!v) });
                }}
                className="data-[state=checked]:bg-red-600"
              />
            </div>
            <p className="mt-2 text-xs italic text-red-500">
              Activating this will hide your parlour from the marketplace immediately.
            </p>
          </div>
        </div>

        {/* Right — Alerts */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-brand-purple-600" />
                <h2 className="font-bold text-gray-900">Recent Platform Alerts</h2>
              </div>
              <button
                onClick={() => markRead.mutate()}
                className="text-xs font-semibold text-brand-purple-600 hover:underline"
              >
                Mark all as read
              </button>
            </div>

            <div className="space-y-3">
              {alertList.map((alert) => (
                <div key={alert.id} className={cn("flex gap-3 rounded-xl p-3 transition-colors", alert.isRead ? "bg-gray-50" : "bg-brand-purple-50")}>
                  <div className={cn("mt-0.5 h-8 w-8 shrink-0 rounded-lg flex items-center justify-center text-white text-xs", ALERT_COLORS[alert.type] ?? "bg-gray-500")}>
                    📅
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn("text-sm font-semibold", alert.type === "BOOKING" ? "text-brand-purple-700" : alert.type === "CANCELLATION" ? "text-red-600" : "text-gray-700")}>
                        {alert.type === "BOOKING" ? "Appointment Booked" : alert.type === "CANCELLATION" ? "Reservation Cancelled" : "Platform Update"}
                      </p>
                      <span className="shrink-0 text-[10px] text-gray-400">{timeAgo(alert.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-600">{alert.message}</p>
                    {alert.type === "BOOKING" && (
                      <div className="mt-2 flex gap-2">
                        <button className="rounded-lg border border-brand-purple-400 px-3 py-1 text-[10px] font-bold text-brand-purple-600">VIEW DETAILS</button>
                        <button className="rounded-lg bg-brand-purple-100 px-3 py-1 text-[10px] font-bold text-brand-purple-700">CONFIRM</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-col items-center gap-2 text-gray-300">
              <div className="h-8 w-8 rounded-full border-2 border-gray-200 flex items-center justify-center text-sm">↺</div>
              <p className="text-xs">Scroll for older alerts</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
