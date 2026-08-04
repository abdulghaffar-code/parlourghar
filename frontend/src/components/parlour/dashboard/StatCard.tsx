import { type LucideIcon } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";

interface StatCardProps {
  icon: LucideIcon;
  iconBg: string;
  label: string;
  value: string | number;
  subtitle?: string;
  badge?: { text: string; positive?: boolean };
  isCurrency?: boolean;
}

export function StatCard({ icon: Icon, iconBg, label, value, subtitle, badge, isCurrency }: StatCardProps) {
  return (
    <div className="group rounded-[1.25rem] border border-white/40 bg-white/70 backdrop-blur-md p-6 shadow-soft transition-all duration-300 hover:shadow-glow hover:-translate-y-1">
      <div className="flex items-start justify-between mb-4">
        <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110", iconBg)}>
          <Icon className="h-6 w-6" />
        </div>
        {badge && (
          <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase", badge.positive !== false ? "bg-green-100/80 text-green-700" : "bg-gray-100/80 text-gray-600")}>
            {badge.text}
          </span>
        )}
      </div>
      <p className="text-sm text-gray-500 font-medium tracking-wide">{label}</p>
      <p className="mt-1 text-3xl font-bold text-gray-900 tracking-tight">
        {isCurrency && typeof value === "number" ? (
          <>
            <span className="text-lg font-bold text-gray-400 mr-1">PKR</span>
            {value.toLocaleString("en-PK")}
          </>
        ) : value}
      </p>
      {subtitle && <p className="mt-2 text-xs text-gray-400 font-medium">{subtitle}</p>}
    </div>
  );
}
