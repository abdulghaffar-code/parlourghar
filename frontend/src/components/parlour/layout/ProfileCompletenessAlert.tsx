"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { AlertTriangle, MapPin, ImageIcon, Scissors, Users, ArrowRight } from "lucide-react";
import { useSalonCompleteness } from "@/hooks/useSalonCompleteness";
import { useToastStore } from "@/store/toastStore";

const MISSING_ITEMS: { key: "location" | "media" | "services" | "staff"; label: string; href: string; icon: typeof MapPin }[] = [
  { key: "location", label: "Location", href: "/parlour/settings", icon: MapPin },
  { key: "media", label: "Media (logo & cover photo)", href: "/parlour/media", icon: ImageIcon },
  { key: "services", label: "Services", href: "/parlour/services", icon: Scissors },
  { key: "staff", label: "Staff", href: "/parlour/staff", icon: Users },
];

/**
 * Persistent banner (rendered on every dashboard page via ParlourShell) plus
 * a recurring toast, both nagging the owner until location/media/services/
 * staff are all in place — an approved salon missing any of these has
 * nothing bookable to show a client, so it stays hidden from the public
 * site (enforced backend-side in salons.service.ts) until this clears.
 */
export function ProfileCompletenessAlert() {
  const { data: completeness } = useSalonCompleteness();
  const pushToast = useToastStore((s) => s.push);
  const reminderTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const missing = completeness ? MISSING_ITEMS.filter((item) => !completeness[item.key]) : [];
  const isIncomplete = Boolean(completeness) && !completeness!.isComplete;

  useEffect(() => {
    if (reminderTimer.current) {
      clearInterval(reminderTimer.current);
      reminderTimer.current = null;
    }
    if (!isIncomplete) return;

    const fire = () =>
      pushToast({
        variant: "warning",
        title: "Your parlour is hidden from clients",
        description: `Missing: ${missing.map((m) => m.label).join(", ")}. Complete your profile to start receiving bookings.`,
      });

    fire();
    reminderTimer.current = setInterval(fire, 5000);
    return () => {
      if (reminderTimer.current) clearInterval(reminderTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIncomplete, missing.map((m) => m.key).join(",")]);

  if (!isIncomplete) return null;

  return (
    <div className="mx-4 mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 sm:mx-6 sm:mt-6 lg:mx-8">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-amber-800">
            Your parlour isn&apos;t visible to clients yet
          </p>
          <p className="mt-0.5 text-xs text-amber-700">
            Complete the items below — an incomplete profile is hidden from search, nearby, and featured listings on the public site.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {missing.map(({ key, label, href, icon: Icon }) => (
              <Link
                key={key}
                href={href}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100"
              >
                <Icon className="h-3.5 w-3.5" />
                Add {label}
                <ArrowRight className="h-3 w-3" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
