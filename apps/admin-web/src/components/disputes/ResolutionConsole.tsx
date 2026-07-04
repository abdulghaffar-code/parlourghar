"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { useAddDisputeMessage, useResolveDispute } from "@/hooks/useDisputes";
import { Send, CheckCircle, RotateCcw } from "lucide-react";

interface DisputeDetail {
  id: string;
  reasonTag: string;
  status: string;
  systemDiagnosisNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
  salon: { name: string; id: string };
  client: { name: string };
  booking: {
    bookingRef: string;
    total: number;
    serviceFee: number;
    slotTime: string;
    status: string;
  };
  messages: Array<{ id: string; senderType: string; message: string; createdAt: string }>;
}

export function ResolutionConsole({ dispute }: { dispute: DisputeDetail }) {
  const [msg, setMsg] = useState("");
  const addMessage = useAddDisputeMessage();
  const resolve = useResolveDispute();

  function sendMessage() {
    if (!msg.trim()) return;
    addMessage.mutate({ id: dispute.id, message: msg, senderType: "OPERATOR" });
    setMsg("");
  }

  const isOpen = dispute.status === "OPEN";

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Transaction metadata */}
      <div className="rounded-2xl border bg-white p-5">
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-sm font-bold text-gray-900">Transaction Metadata</h3>
          <StatusBadge status={dispute.status as any} />
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
          <div><span className="text-gray-400">Booking Ref</span><p className="font-mono font-semibold text-gray-700">{dispute.booking.bookingRef}</p></div>
          <div><span className="text-gray-400">Merchant ID</span><p className="font-mono font-semibold text-gray-700">{dispute.salon.id.slice(-10)}</p></div>
          <div><span className="text-gray-400">Transaction Value</span><p className="font-semibold text-gray-800">{formatCurrency(dispute.booking.total)}</p></div>
          <div><span className="text-gray-400">Service Fee</span><p className="font-semibold text-gray-800">{formatCurrency(dispute.booking.serviceFee)}</p></div>
          <div><span className="text-gray-400">Booking Slot</span><p className="font-semibold text-gray-800">{formatDateTime(dispute.booking.slotTime)}</p></div>
          <div><span className="text-gray-400">Booking Status</span><p className="font-semibold text-gray-800">{dispute.booking.status}</p></div>
        </div>
      </div>

      {/* System diagnosis */}
      {dispute.systemDiagnosisNote && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-semibold text-amber-700 mb-1">System Diagnosis</p>
          <p className="text-xs text-amber-800">{dispute.systemDiagnosisNote}</p>
        </div>
      )}

      {/* Live override panel / chat */}
      <div className="flex-1 rounded-2xl border bg-white flex flex-col">
        <div className="border-b px-5 py-3">
          <h3 className="text-sm font-bold text-gray-900">Live Override Panel</h3>
          <p className="text-xs text-gray-400">{dispute.salon.name} ↔ {dispute.client.name}</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[160px] max-h-48">
          {dispute.messages.map((m) => (
            <div key={m.id} className={`flex ${m.senderType === "OPERATOR" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-xl px-3 py-2 text-xs ${
                m.senderType === "OPERATOR"
                  ? "bg-brand-purple-600 text-white"
                  : m.senderType === "SYSTEM"
                  ? "bg-gray-100 text-gray-600 italic"
                  : "bg-gray-100 text-gray-800"
              }`}>
                <p className="font-medium text-[10px] mb-0.5 opacity-70">{m.senderType}</p>
                <p>{m.message}</p>
              </div>
            </div>
          ))}
        </div>

        {isOpen && (
          <div className="border-t p-3 flex gap-2">
            <input
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Type operator message..."
              className="flex-1 rounded-xl border border-input bg-gray-50 px-3 py-2 text-xs focus:border-brand-purple-400 focus:outline-none"
            />
            <button
              onClick={sendMessage}
              disabled={addMessage.isPending}
              className="rounded-xl bg-brand-purple-600 p-2 text-white hover:bg-brand-purple-700"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Resolution actions */}
      {isOpen && (
        <div className="flex gap-3">
          <Button
            variant="success"
            className="flex-1 gap-2"
            disabled={resolve.isPending}
            onClick={() => resolve.mutate({ id: dispute.id, action: "RESOLVED_PAID" })}
          >
            <CheckCircle className="h-4 w-4" /> Release Payment to Salon
          </Button>
          <Button
            variant="outline"
            className="flex-1 gap-2 text-blue-600 border-blue-200 hover:bg-blue-50"
            disabled={resolve.isPending}
            onClick={() => resolve.mutate({ id: dispute.id, action: "RESOLVED_REFUNDED" })}
          >
            <RotateCcw className="h-4 w-4" /> Issue Client Refund
          </Button>
        </div>
      )}
    </div>
  );
}
