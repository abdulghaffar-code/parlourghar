"use client";
import { useState } from "react";
import { Shield, Bell, CreditCard, AlertTriangle, Eye, EyeOff } from "lucide-react";
import { usePayoutSettings, useUpdatePayoutSettings, usePlatformAlerts, useMarkAlertsRead, useEmergencyShutdown } from "@/hooks/usePayouts";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, timeAgo } from "@/lib/utils";
import type { PlatformAlert } from "@/types/parlour";

const MOCK_ALERTS: PlatformAlert[] = [
  { id: "1", salonId: "s1", type: "BOOKING", message: "Alizeh Shah has reserved Bridal Rajasthani Mehendi for October 24 at 02:00 PM.", isRead: false, createdAt: new Date(Date.now() - 5*60*1000).toISOString() },
  { id: "2", salonId: "s1", type: "PLATFORM", message: "Karachi Sindh Services Tax (SST) rate configuration updated to 13% auto-compliance.", isRead: false, createdAt: new Date(Date.now() - 2*60*60*1000).toISOString() },
  { id: "3", salonId: "s1", type: "CANCELLATION", message: "Client Sidra Ali cancelled appointment PG-4521 due to personal scheduling conflict.", isRead: false, createdAt: new Date(Date.now() - 4*60*60*1000).toISOString() },
];

const ALERT_COLORS: Record<string, string> = {
  BOOKING:      "bg-brand-purple-500",
  PLATFORM:     "bg-gray-500",
  CANCELLATION: "bg-red-500",
};

export default function SettingsPage() {
  const [showAccNum, setShowAccNum] = useState(false);
  const [pwForm, setPwForm] = useState({ newPassword: "", confirmPassword: "" });
  const [bankForm, setBankForm] = useState({ bankName: "Habib Bank Limited", accountNumber: "PK24 HABB 0001 2345" });

  const { data: settings } = usePayoutSettings();
  const { data: alerts } = usePlatformAlerts();
  const updateSettings = useUpdatePayoutSettings();
  const markRead = useMarkAlertsRead();
  const emergencyShutdown = useEmergencyShutdown();

  const alertList: PlatformAlert[] = (alerts as PlatformAlert[] | undefined) ?? MOCK_ALERTS;
  const codEnabled = (settings as { codEnabled?: boolean } | undefined)?.codEnabled ?? true;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-purple-700">Portal Settings</h1>
          <p className="text-sm text-gray-500">Configure your business operations and manage system alerts.</p>
        </div>
        <Button variant="magenta" onClick={() => updateSettings.mutate({ codEnabled, ...bankForm })} disabled={updateSettings.isPending}>
          💾 Save All Changes
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left — settings forms */}
        <div className="lg:col-span-3 space-y-5">
          {/* Payout Preferences */}
          <div className="rounded-2xl border bg-white p-6">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard className="h-5 w-5 text-brand-purple-600" />
              <h2 className="font-bold text-gray-900">Instant Payout Preferences</h2>
            </div>

            <div className="flex items-center justify-between rounded-xl border p-4 mb-4">
              <div>
                <p className="font-semibold text-gray-900 text-sm">Cash on Delivery (COD) Model</p>
                <p className="text-xs text-gray-500">Allow clients to pay at the salon after service.</p>
              </div>
              <Switch
                checked={codEnabled}
                onCheckedChange={(v) => updateSettings.mutate({ codEnabled: v })}
              />
            </div>

            <div>
              <p className="text-sm font-semibold text-gray-700 mb-3">Bank Transfer Payout Info</p>
              <div className="space-y-3">
                <div>
                  <Label className="text-[10px] uppercase tracking-wider text-gray-400">Bank Name</Label>
                  <Input value={bankForm.bankName} onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })} />
                </div>
                <div>
                  <Label className="text-[10px] uppercase tracking-wider text-gray-400">Account Number</Label>
                  <div className="relative">
                    <Input
                      type={showAccNum ? "text" : "password"}
                      value={bankForm.accountNumber}
                      onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAccNum(!showAccNum)}
                      className="absolute right-3 top-2.5 text-gray-400"
                    >
                      {showAccNum ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button className="text-sm font-semibold text-brand-purple-600 hover:underline">✏ Update Banking Details</button>
              </div>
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
                checked={false}
                onCheckedChange={(v) => emergencyShutdown.mutate(v)}
                className="data-[state=checked]:bg-red-600"
              />
            </div>
            <p className="mt-2 text-xs italic text-red-500">
              Activating this will hide your parlour from the marketplace immediately.
            </p>
          </div>

          {/* Security & Access */}
          <div className="rounded-2xl border bg-white p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="h-5 w-5 text-brand-purple-600" />
              <h2 className="font-bold text-gray-900">Security &amp; Access</h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>New Password</Label>
                <Input type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} placeholder="••••••••" />
              </div>
              <div>
                <Label>Confirm Password</Label>
                <Input type="password" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} placeholder="••••••••" />
              </div>
            </div>
            <Button variant="outline" className="mt-4 w-full">Update Security Passwords</Button>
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

            <button className="mt-3 w-full text-center text-xs font-semibold text-brand-purple-600 hover:underline">
              View Full Audit Log ↗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
