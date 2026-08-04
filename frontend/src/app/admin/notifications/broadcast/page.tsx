"use client";
import { useAdminUiStore } from "@/store/adminUiStore";
import { useSendBroadcast } from "@/hooks/useBroadcast";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Bell, Smartphone, Send, Clock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const AUDIENCE_OPTIONS = [
  { value: "ALL", label: "All Platform Users" },
  { value: "PARLOUR_OWNERS", label: "Parlour Owners Only" },
  { value: "CLIENTS", label: "Clients Only" },
];

const URGENCY_OPTIONS = [
  { value: "LOW", label: "Low — Informational" },
  { value: "NORMAL", label: "Normal — Standard Alert" },
  { value: "HIGH", label: "High — Urgent Notice" },
  { value: "CRITICAL", label: "Critical — Emergency" },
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
        <Link href="/admin/notifications" className="rounded-xl border p-2 hover:bg-gray-100">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Dispatch Room</h1>
          <p className="text-sm text-gray-500">Send Notification Broadcast to Platform Users</p>
        </div>
      </div>

      {sent && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700 font-medium">
          Broadcast transmitted successfully!
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: form */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border bg-white p-6 space-y-4">
            <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
              <Bell className="h-4 w-4 text-brand-purple-600" /> Broadcast Configuration
            </h3>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Target Audience</label>
              <div className="grid grid-cols-3 gap-2">
                {AUDIENCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => updateBroadcastDraft({ targetAudience: opt.value })}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                      d.targetAudience === opt.value
                        ? "border-brand-purple-500 bg-brand-purple-50 text-brand-purple-700"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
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

            <div className="flex gap-3 pt-2">
              <Button onClick={handleTransmit} disabled={send.isPending || !d.messageBody.trim()} className="gap-2 flex-1">
                <Send className="h-4 w-4" />
                {send.isPending ? "Transmitting…" : "Transmit Immediate Broadcast Alert"}
              </Button>
              <Button variant="outline" className="gap-2">
                <Clock className="h-4 w-4" /> Schedule Later
              </Button>
            </div>
          </div>
        </div>

        {/* Right: mobile preview */}
        <div>
          <div className="rounded-2xl border bg-white p-6">
            <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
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
                  <p className="text-[10px] font-bold text-gray-900 mb-1">
                    {d.urgencyLevel === "CRITICAL" ? "🚨 " : d.urgencyLevel === "HIGH" ? "⚠️ " : "📢 "}
                    {d.urgencyLevel} Alert
                  </p>
                  <p className="text-[9px] text-gray-600 leading-relaxed">
                    {d.messageBody || "Your broadcast message preview will appear here..."}
                  </p>
                  {d.geoFocus && (
                    <p className="mt-1.5 text-[8px] text-brand-purple-600 font-medium">📍 {d.geoFocus}</p>
                  )}
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-gray-400">
              → {AUDIENCE_OPTIONS.find((a) => a.value === d.targetAudience)?.label}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
