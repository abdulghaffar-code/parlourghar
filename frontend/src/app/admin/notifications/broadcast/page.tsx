"use client";
import { useAdminUiStore } from "@/store/adminUiStore";
import { useSendBroadcast } from "@/hooks/useBroadcast";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowRight, Bell, Smartphone, Send, Clock, AlertTriangle, AlertCircle, Megaphone, MapPin } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const AUDIENCE_OPTIONS = [
  { value: "ALL", label: "All Platform Users" },
  { value: "PARLOUR_OWNERS", label: "Parlour Owners Only" },
  { value: "CLIENTS", label: "Clients Only" },
];

const URGENCY_OPTIONS = [
  { value: "LOW", label: "Low: Informational" },
  { value: "NORMAL", label: "Normal: Standard Alert" },
  { value: "HIGH", label: "High: Urgent Notice" },
  { value: "CRITICAL", label: "Critical: Emergency" },
];

const KARACHI_ZONES = ["", "All Karachi", "Clifton", "DHA", "Gulshan-e-Iqbal", "North Karachi", "Saddar", "PECHS"];

export default function BroadcastPage() {
  const { broadcastDraft: d, updateBroadcastDraft, resetBroadcastDraft } = useAdminUiStore();
  const send = useSendBroadcast();
  const [sent, setSent] = useState(false);

  function handleTransmit() {
    send.mutate(d, {
      onSuccess: () => {
        setSent(true);
        resetBroadcastDraft();
        setTimeout(() => setSent(false), 3000);
      },
    });
  }

  const charCount = d.messageBody.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/admin/notifications" className="rounded-xl border border-gray-200 bg-white p-2 shadow-sm transition-colors hover:bg-gray-50">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Dispatch Room</h1>
          <p className="mt-1 text-sm text-gray-500">Send Notification Broadcast to Platform Users</p>
        </div>
      </div>

      {sent && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Broadcast transmitted successfully!
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: form */}
        <div className="lg:col-span-2 space-y-4">
          <div className="space-y-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Bell className="h-4 w-4 text-brand-purple-600" /> Broadcast Configuration
            </h3>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Target Audience</label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {AUDIENCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => updateBroadcastDraft({ targetAudience: opt.value })}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                      d.targetAudience === opt.value
                        ? "border-transparent bg-gradient-to-r from-brand-purple-600 to-brand-magenta-500 text-white shadow-sm shadow-brand-purple-600/25"
                        : "border-gray-200 text-gray-600 hover:border-brand-purple-200 hover:bg-brand-purple-50/50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Urgency Level</label>
                <select
                  value={d.urgencyLevel}
                  onChange={(e) => updateBroadcastDraft({ urgencyLevel: e.target.value })}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm focus:border-brand-purple-400 focus:outline-none"
                >
                  {URGENCY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Geographical Focus</label>
                <select
                  value={d.geoFocus}
                  onChange={(e) => updateBroadcastDraft({ geoFocus: e.target.value })}
                  className="w-full h-10 rounded-xl border border-input bg-white px-3 text-sm focus:border-brand-purple-400 focus:outline-none"
                >
                  {KARACHI_ZONES.map((z) => (
                    <option key={z} value={z}>{z || "All Zones"}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-gray-700">Message Body</label>
                <span className={`text-xs ${charCount > 140 ? "text-red-500" : "text-gray-400"}`}>{charCount}/160</span>
              </div>
              <textarea
                rows={5}
                value={d.messageBody}
                onChange={(e) => updateBroadcastDraft({ messageBody: e.target.value })}
                maxLength={160}
                placeholder="Type your broadcast message here..."
                className="w-full resize-none rounded-xl border border-input bg-white px-4 py-3 text-sm focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button onClick={handleTransmit} disabled={send.isPending || !d.messageBody.trim()} className="gap-2 sm:flex-1">
                <Send className="h-4 w-4" />
                {send.isPending ? "Transmitting…" : "Broadcast Alert"}
              </Button>
              <Button variant="outline" className="gap-2">
                <Clock className="h-4 w-4" /> Schedule Later
              </Button>
            </div>
          </div>
        </div>

        {/* Right: mobile preview */}
        <div>
          <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-gray-900">
              <Smartphone className="h-4 w-4" /> Live Alert Preview
            </h3>
            <div className="mx-auto w-48 rounded-[28px] border-4 border-gray-800 bg-gray-900 p-2 shadow-xl">
              <div className="rounded-[20px] bg-white overflow-hidden">
                <div className="bg-gray-100 px-3 py-2 flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-full bg-brand-magenta-500" />
                  <span className="text-[10px] font-bold text-gray-700">ParlourGhar</span>
                  <span className="ml-auto text-[8px] text-gray-400">now</span>
                </div>
                <div className="px-3 py-3">
                  <p className="flex items-center gap-1 text-[10px] font-bold text-gray-900 mb-1">
                    {d.urgencyLevel === "CRITICAL" ? (
                      <AlertTriangle className="h-3 w-3 text-red-500" />
                    ) : d.urgencyLevel === "HIGH" ? (
                      <AlertCircle className="h-3 w-3 text-amber-500" />
                    ) : (
                      <Megaphone className="h-3 w-3 text-brand-purple-500" />
                    )}
                    {d.urgencyLevel} Alert
                  </p>
                  <p className="text-[9px] text-gray-600 leading-relaxed">
                    {d.messageBody || "Your broadcast message preview will appear here..."}
                  </p>
                  {d.geoFocus && (
                    <p className="mt-1.5 flex items-center gap-1 text-[8px] text-brand-purple-600 font-medium">
                      <MapPin className="h-2.5 w-2.5" />
                      {d.geoFocus}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <p className="mt-3 flex items-center justify-center gap-1 text-center text-xs text-gray-400">
              <ArrowRight className="h-3 w-3" />
              {AUDIENCE_OPTIONS.find((a) => a.value === d.targetAudience)?.label}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
