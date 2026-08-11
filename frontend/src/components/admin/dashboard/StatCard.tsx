import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  alert?: boolean;
  alertCount?: number;
}

export function StatCard({ title, value, subtitle, icon: Icon, iconColor = "text-brand-purple-600", iconBg = "bg-brand-purple-50", alert, alertCount }: StatCardProps) {
  const hasAlert = alert && alertCount !== undefined && alertCount > 0;
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)] hover:ring-1 hover:ring-brand-purple-200/60",
        hasAlert && "ring-1 ring-amber-200"
      )}
    >
      {/* Soft radial glow in the corner — the one purely decorative touch,
          echoes the icon's own tint without adding more visual weight. */}
      <div className={cn("pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-[0.15] blur-2xl transition-opacity duration-300 group-hover:opacity-30", iconBg)} />

      <div className="relative flex items-start justify-between">
        <div className={cn("flex h-11 w-11 items-center justify-center rounded-2xl shadow-inner", iconBg)}>
          <Icon className={cn("h-5 w-5", iconColor)} />
        </div>
        {hasAlert && (
          <span className="relative flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white shadow-sm shadow-red-500/30">
            <span className="absolute inset-0 animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative">{alertCount}</span>
          </span>
        )}
      </div>
      <p className="relative mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">{value}</p>
      <p className="relative mt-1.5 text-sm font-semibold text-gray-600">{title}</p>
      {subtitle && <p className="relative mt-0.5 text-xs text-gray-400">{subtitle}</p>}
    </div>
  );
}
