"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2, Clock, Hourglass, Gift, Info, MapPin, Map,
} from "lucide-react";
import { useNotificationStore, type NotificationCategory, type NotificationKind, type AppNotification } from "@/store/notificationStore";
import { cn } from "@/lib/utils";

type NotifAction = { label: string; href: string; variant: "solid" | "outline" | "link"; icon?: typeof MapPin };

interface DisplayNotification extends AppNotification {
  timeLabel?: string;
  actions?: NotifAction[];
}

const TABS: { key: "all" | NotificationCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "booking", label: "Booking Updates" },
  { key: "reminder", label: "Reminders" },
  { key: "offer", label: "Offers" },
];

const KIND_STYLES: Record<NotificationKind, { bg: string; icon: typeof CheckCircle2; color: string }> = {
  success: { bg: "bg-green-100", icon: CheckCircle2, color: "text-green-600" },
  reminder: { bg: "bg-gradient-to-br from-amber-500 to-red-500", icon: Clock, color: "text-white" },
  pending: { bg: "bg-amber-100", icon: Hourglass, color: "text-amber-600" },
  offer: { bg: "bg-brand-purple-100", icon: Gift, color: "text-brand-purple-600" },
  info: { bg: "bg-brand-purple-100", icon: Info, color: "text-brand-purple-600" },
};

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min${mins > 1 ? "s" : ""} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

function NotificationCard({ n }: { n: DisplayNotification }) {
  const style = KIND_STYLES[n.kind] ?? KIND_STYLES.info;
  const Icon = style.icon;
  const unread = !n.read;

  return (
    <div
      className={cn(
        "flex gap-4 rounded-2xl px-5 py-4 transition-colors",
        unread
          ? "border-l-4 border-brand-purple-600 bg-brand-purple-50"
          : "border border-gray-200 bg-white"
      )}
    >
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", style.bg)}>
        <Icon className={cn("h-4.5 w-4.5", style.color)} style={{ width: 18, height: 18 }} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-4">
          <p className="font-semibold text-gray-900">{n.title}</p>
          <span className="shrink-0 whitespace-nowrap text-xs text-gray-400">
            {n.timeLabel ?? relativeTime(n.createdAt)}
          </span>
        </div>
        {n.description && (
          <p className="mt-0.5 text-sm text-gray-600">{n.description}</p>
        )}

        {n.actions && n.actions.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {n.actions.map((a) => {
              const AIcon = a.icon;
              if (a.variant === "solid") {
                return (
                  <Link
                    key={a.label}
                    href={a.href}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-purple-700 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-purple-800"
                  >
                    {AIcon && <AIcon className="h-4 w-4" />}
                    {a.label}
                  </Link>
                );
              }
              if (a.variant === "outline") {
                return (
                  <Link
                    key={a.label}
                    href={a.href}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-purple-500 px-5 py-2 text-sm font-semibold text-brand-purple-700 hover:bg-brand-purple-50"
                  >
                    {AIcon && <AIcon className="h-4 w-4" />}
                    {a.label}
                  </Link>
                );
              }
              return (
                <Link
                  key={a.label}
                  href={a.href}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-purple-700 hover:underline"
                >
                  {AIcon && <AIcon className="h-4 w-4" />}
                  {a.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function NotificationsPage() {
  const { items, markAllRead } = useNotificationStore();
  const [tab, setTab] = useState<"all" | NotificationCategory>("all");

  // Real-time notifications only — pushed live by the socket bridge
  // (useSocket → booking:new / booking:status events). No demo content.
  const all: DisplayNotification[] = useMemo(() => items, [items]);

  const unreadCount = all.filter((n) => !n.read).length;

  const visible = useMemo(
    () => (tab === "all" ? all : all.filter((n) => n.category === tab)),
    [all, tab]
  );

  return (
    <div className="min-h-screen bg-[#FBF4F1] py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-brand-purple-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                {unreadCount} New
              </span>
            )}
          </div>
          <button
            onClick={markAllRead}
            className="text-sm font-semibold text-brand-purple-700 hover:underline"
          >
            Mark all as read
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map(({ key, label }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-purple-700 text-white"
                    : "bg-brand-purple-50 text-gray-600 hover:bg-brand-purple-100"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* List */}
        <div className="mt-6 space-y-4 pb-10">
          {visible.length > 0 ? (
            visible.map((n) => <NotificationCard key={n.id} n={n} />)
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 py-16 text-center text-sm text-gray-400">
              No notifications in this category.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
