"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUpdateCommission } from "@/hooks/useMerchants";
import { X } from "lucide-react";

interface Props {
  salonId: string;
  salonName: string;
  currentRate: number;
  onClose: () => void;
}

export function CommissionModal({ salonId, salonName, currentRate, onClose }: Props) {
  const [rate, setRate] = useState(currentRate);
  const mutation = useUpdateCommission();

  function handleSave() {
    mutation.mutate({ id: salonId, rate }, { onSuccess: onClose });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-gray-900">Configure Commission</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>
        </div>
        <p className="text-sm text-gray-500 mb-4">{salonName}</p>
        <div className="mb-4">
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Commission Rate (%)</label>
          <Input
            type="number"
            min={0}
            max={50}
            step={0.5}
            value={rate}
            onChange={(e) => setRate(parseFloat(e.target.value))}
          />
          <p className="mt-1 text-xs text-gray-400">Platform takes this % from each booking revenue.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={handleSave} disabled={mutation.isPending} className="flex-1">
            {mutation.isPending ? "Saving…" : "Save Commission"}
          </Button>
        </div>
      </div>
    </div>
  );
}
