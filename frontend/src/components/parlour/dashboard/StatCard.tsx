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
    <div className="group min-w-0 rounded-[1.25rem] border border-white/40 bg-white/70 backdrop-blur-md p-4 shadow-soft transition-all duration-300 hover:shadow-glow hover:-translate-y-1 sm:p-6">
      <div className="mb-3 flex items-start justify-between gap-2 sm:mb-4">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 sm:h-12 sm:w-12", iconBg)}>
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
        {badge && (
          <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase", badge.positive !== false ? "bg-green-100/80 text-green-700" : "bg-gray-100/80 text-gray-600")}>
            {badge.text}
          </span>
        )}
      </div>
      <p className="truncate text-sm text-gray-500 font-medium tracking-wide">{label}</p>
      <p className="mt-1 break-words text-2xl font-bold text-gray-900 tracking-tight sm:text-3xl">
        {isCurrency && typeof value === "number" ? (
          <>
            <span className="mr-1 text-base font-bold text-gray-400 sm:text-lg">PKR</span>
            {value.toLocaleString("en-PK")}
          </>
        ) : value}
      </p>
      {subtitle && <p className="mt-2 truncate text-xs text-gray-400 font-medium">{subtitle}</p>}
    </div>
  );
}
