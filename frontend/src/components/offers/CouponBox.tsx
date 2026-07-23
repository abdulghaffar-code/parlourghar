"use client";
import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function CouponBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-col">
        <span className="text-xs text-white/60">Coupon Code</span>
        <span className="font-mono text-lg font-bold text-white">{code}</span>
      </div>
      <button
        onClick={handleCopy}
        className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand-magenta-600 transition-colors hover:bg-gray-100"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" />
            Copied!
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            Copy Code
          </>
        )}
      </button>
    </div>
  );
}
