"use client";
import { PlusCircle, Users, BadgePercent, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";

const ACTIONS = [
  { icon: PlusCircle, label: "Quick Add Service",             href: "/parlour/services?new=1",        color: "text-brand-magenta-500" },
  { icon: Users,      label: "Assign Stylist to Bench",       href: "/parlour/staff",                 color: "text-brand-purple-600" },
  { icon: BadgePercent, label: "Create New Offer",             href: "/parlour/offers",                color: "text-amber-600" },
];

export function QuickAccessConsole() {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-brand-magenta-100 bg-white shadow-soft p-6">
      <h2 className="mb-4 font-display font-semibold text-gray-900">Quick Access Operational Console</h2>
      <div className="space-y-2">
        {ACTIONS.map(({ icon: Icon, label, href, color }) => (
          <button
            key={label}
            onClick={() => router.push(href)}
            className="flex w-full items-center justify-between rounded-xl border border-brand-magenta-200 px-4 py-3.5 hover:bg-brand-magenta-50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <Icon className={`h-4 w-4 ${color}`} />
              <span className="text-sm font-medium text-gray-700">{label}</span>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-brand-magenta-500 transition-colors" />
          </button>
        ))}
      </div>
    </div>
  );
}
