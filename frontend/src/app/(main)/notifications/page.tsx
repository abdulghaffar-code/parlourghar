"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell, CheckCircle2, Clock, Hourglass, Gift, Info, MapPin,
  CalendarClock, Trash2, BellOff,
} from "lucide-react";
import { useNotificationStore, type NotificationCategory, type NotificationKind, type AppNotification } from "@/store/notificationStore";
import { useSyncServerNotifications, useMarkAllNotificationsRead } from "@/hooks/useNotifications";
import { EmptyState } from "@/components/shared/EmptyState";
import { cn } from "@/lib/utils";

type NotifAction = { label: string; href: string; variant: "solid" | "outline" | "link"; icon?: typeof MapPin };

interface DisplayNotification extends AppNotification {
  timeLabel?: string;
  actions?: NotifAction[];
}

const TABS: { key: "all" | NotificationCategory; label: string; icon: typeof Bell }[] = [
  { key: "all", label: "All", icon: Bell },
  { key: "booking", label: "Bookings", icon: CalendarClock },
  { key: "reminder", label: "Reminders", icon: Clock },
  { key: "offer", label: "Offers", icon: Gift },
];

const KIND_STYLES: Record<NotificationKind, { bg: string; icon: typeof CheckCircle2; color: string }> = {
  success: { bg: "bg-gradient-to-br from-emerald-400 to-green-600", icon: CheckCircle2, color: "text-white" },
  reminder: { bg: "bg-gradient-to-br from-amber-500 to-red-500", icon: Clock, color: "text-white" },
  pending: { bg: "bg-gradient-to-br from-amber-300 to-amber-500", icon: Hourglass, color: "text-white" },
  offer: { bg: "bg-gradient-to-br from-brand-magenta-400 to-brand-purple-600", icon: Gift, color: "text-white" },
  info: { bg: "bg-gradient-to-br from-brand-purple-400 to-brand-purple-600", icon: Info, color: "text-white" },
};

const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  booking: "Booking",
  reminder: "Reminder",
  offer: "Offer",
  system: "System",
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

/** Buckets a timestamp into "Today" / "Yesterday" / "Earlier" for grouped sections. */
function dayBucket(ts: number): "Today" | "Yesterday" | "Earlier" {
  const startOfDay = (t: number) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const diffDays = Math.round((startOfDay(Date.now()) - startOfDay(ts)) / 86400000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return "Earlier";
}

function NotificationCard({ n }: { n: DisplayNotification }) {
  const style = KIND_STYLES[n.kind] ?? KIND_STYLES.info;
  const Icon = style.icon;
  const unread = !n.read;

  return (
    <div
      className={cn(
        "group relative flex gap-3 overflow-hidden rounded-2xl px-4 py-4 shadow-sm ring-1 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:gap-4 sm:px-5",
        unread
          ? "bg-gradient-to-r from-brand-purple-50 to-white ring-brand-purple-200"
          : "bg-white ring-black/5"
      )}
    >
      {/* Absolute overlay so the whole card is clickable without nesting
          interactive elements — server-pushed notifications (e.g. admin
          broadcasts) carry a live URL to open. */}
      {n.url && <a href={n.url} className="absolute inset-0 z-0" aria-label={n.title} />}
      {unread && (
        <span className="absolute right-4 top-4 h-2 w-2 shrink-0 animate-pulse rounded-full bg-brand-magenta-500" />
      )}

      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm sm:h-11 sm:w-11",
          style.bg,
          unread && "ring-4 ring-white"
        )}
      >
        <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={2.25} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 pr-4">
          <p className={cn("text-sm sm:text-base", unread ? "font-bold text-gray-900" : "font-semibold text-gray-800")}>
            {n.title}
          </p>
          <span className="shrink-0 whitespace-nowrap text-xs text-gray-400">
            {n.timeLabel ?? relativeTime(n.createdAt)}
          </span>
        </div>
        {n.description && (
          <p className="mt-0.5 text-sm text-gray-500">{n.description}</p>
        )}

        <div className="mt-2 flex items-center gap-2">
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
            {CATEGORY_LABEL[n.category]}
          </span>
        </div>

        {n.actions && n.actions.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {n.actions.map((a) => {
              const AIcon = a.icon;
              if (a.variant === "solid") {
                return (
                  <Link
                    key={a.label}
                    href={a.href}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-purple-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-purple-800"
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-purple-500 px-5 py-2 text-sm font-semibold text-brand-purple-700 transition hover:bg-brand-purple-50"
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
  const { items, markAllRead, clear } = useNotificationStore();
  const markAllReadServer = useMarkAllNotificationsRead();
  const [tab, setTab] = useState<"all" | NotificationCategory>("all");

  // Pulls in server-pushed notifications (admin broadcasts) on load, merged
  // with the real-time, socket-only ones (booking:new / booking:status).
  useSyncServerNotifications();

  const all: DisplayNotification[] = useMemo(() => items, [items]);
  const unreadCount = all.filter((n) => !n.read).length;

  // Simply being on this page IS "read" — no separate button to press.
  // Runs once per visit; any genuinely new item that arrives afterward
  // (socket push, or hydrate() picking up a server row not seen locally
  // yet) still lands unread, since this doesn't touch items added later.
  useEffect(() => {
    if (unreadCount > 0) {
      markAllRead();
      markAllReadServer.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo<Record<"all" | NotificationCategory, number>>(
    () => ({
      all: all.length,
      booking: all.filter((n) => n.category === "booking").length,
      reminder: all.filter((n) => n.category === "reminder").length,
      offer: all.filter((n) => n.category === "offer").length,
      system: all.filter((n) => n.category === "system").length,
    }),
    [all]
  );

  const visible = useMemo(
    () => (tab === "all" ? all : all.filter((n) => n.category === tab)),
    [all, tab]
  );

  const groups = useMemo(() => {
    const buckets: Record<"Today" | "Yesterday" | "Earlier", DisplayNotification[]> = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };
    visible.forEach((n) => buckets[dayBucket(n.createdAt)].push(n));
    return (["Today", "Yesterday", "Earlier"] as const).filter((k) => buckets[k].length > 0).map((k) => ({
      label: k,
      items: buckets[k],
    }));
  }, [visible]);

  return (
    <div className="min-h-screen bg-[#FBF4F1] py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-purple-700 via-brand-purple-600 to-brand-magenta-500 px-5 py-6 shadow-lg sm:px-8 sm:py-8">
          <div className="relative flex flex-wrap items-start justify-between gap-5">
            <div className="flex items-center gap-3 sm:gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm sm:h-14 sm:w-14">
                <Bell className="h-6 w-6 text-white sm:h-7 sm:w-7" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-3xl">
                    Notifications
                  </h1>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-brand-purple-700">
                      {unreadCount} New
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-white/80">
                  {unreadCount > 0
                    ? `You have ${unreadCount} unread update${unreadCount > 1 ? "s" : ""}`
                    : "You're all caught up"}
                </p>
              </div>
            </div>

            {all.length > 0 && (
              <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                <button
                  onClick={clear}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white/80 backdrop-blur-sm transition hover:bg-white/20 sm:flex-none"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear all
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            const count = counts[key];
            return (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-purple-700 text-white shadow-sm"
                    : "bg-white text-gray-600 ring-1 ring-black/5 hover:bg-brand-purple-50"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
                {count > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                      active ? "bg-white/20 text-white" : "bg-brand-purple-100 text-brand-purple-700"
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* List */}
        <div className="mt-6 space-y-8 pb-10">
          {groups.length > 0 ? (
            groups.map((group) => (
              <div key={group.label}>
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400">
                  {group.label}
                </p>
                <div className="space-y-3">
                  {group.items.map((n) => (
                    <NotificationCard key={n.id} n={n} />
                  ))}
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              icon={BellOff}
              title="No notifications yet"
              description="Booking updates, reminders, and offers will show up here as they happen."
              className="rounded-2xl border border-dashed border-gray-300 bg-white/60"
            />
          )}
        </div>
      </div>
    </div>
  );
}
