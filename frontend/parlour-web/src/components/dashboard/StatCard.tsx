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
    <div className="rounded-2xl border bg-white p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl", iconBg)}>
          <Icon className="h-4 w-4" />
        </div>
        {badge && (
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", badge.positive !== false ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500")}>
            {badge.text}
          </span>
        )}
      </div>
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="mt-0.5 text-2xl font-bold text-gray-900">
        {isCurrency && typeof value === "number" ? (
          <>
            <span className="text-base font-semibold text-gray-500 mr-1">PKR</span>
            {value.toLocaleString("en-PK")}
          </>
        ) : value}
      </p>
      {subtitle && <p className="mt-1 text-xs text-gray-400">{subtitle}</p>}
    </div>
  );
}
