"use client";
import { useState, useEffect } from "react";
import { Clock } from "lucide-react";
import { getTimeUntil } from "@/lib/utils";

export function CountdownTimer({ expiresAt }: { expiresAt: string }) {
  const [time, setTime] = useState(getTimeUntil(expiresAt));

  useEffect(() => {
    const id = setInterval(() => setTime(getTimeUntil(expiresAt)), 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  if (time.expired) {
    return <span className="text-xs text-gray-400">Offer expired</span>;
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
      <Clock className="h-3.5 w-3.5 text-brand-magenta-500" />
      <span>OFFER ENDS IN</span>
      <span className="font-mono text-gray-900">
        {pad(time.hours)}:{pad(time.minutes)}:{pad(time.seconds)}
      </span>
    </div>
  );
}
