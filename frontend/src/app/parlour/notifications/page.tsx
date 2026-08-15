"use client";
import { useState, useMemo } from "react";
import { Bell, Filter, CheckCheck, Clock, Calendar, Package, AlertTriangle, Info } from "lucide-react";
import { useNotificationStore, type AppNotification, type NotificationCategory } from "@/store/notificationStore";
import { useSyncServerNotifications, useMarkAllNotificationsRead } from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const CATEGORY_CONFIG: Record<NotificationCategory, { label: string; icon: typeof Bell; color: string }> = {
  booking: { label: "Bookings", icon: Calendar, color: "bg-brand-purple-500" },
  reminder: { label: "Reminders", icon: Clock, color: "bg-amber-500" },
  offer: { label: "Offers", icon: Package, color: "bg-green-500" },
  system: { label: "System", icon: AlertTriangle, color: "bg-gray-500" },
};

const KIND_COLORS: Record<string, string> = {
  success: "border-l-green-500",
  pending: "border-l-amber-500",
  reminder: "border-l-blue-500",
  offer: "border-l-pink-500",
  info: "border-l-gray-400",
};

function timeAgoShort(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function NotificationsPage() {
  const { items, markAllRead } = useNotificationStore();
  const markAllReadServer = useMarkAllNotificationsRead();
  // Pulls in server-pushed notifications (admin broadcasts) on load, merged
  // with the real-time, socket-only ones (booking:new / booking:status).
  useSyncServerNotifications();
  const [filter, setFilter] = useState<"all" | NotificationCategory>("all");
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  const filtered = useMemo(() => {
    return items
      .filter((n) => filter === "all" || n.category === filter)
      .filter((n) => !showUnreadOnly || !n.read);
  }, [items, filter, showUnreadOnly]);

  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-purple-700">Notification Center</h1>
          <p className="text-sm text-gray-500">
            {unreadCount > 0 ? `You have ${unreadCount} unread notification${unreadCount !== 1 ? "s" : ""}` : "All caught up. No unread notifications"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowUnreadOnly(!showUnreadOnly)}
            className={cn("gap-1.5", showUnreadOnly && "bg-brand-purple-100 text-brand-purple-700")}
          >
            <Filter className="h-3.5 w-3.5" />
            {showUnreadOnly ? "Show All" : "Unread Only"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              markAllRead();
              markAllReadServer.mutate();
            }}
            className="gap-1.5"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </Button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-medium transition-colors border",
            filter === "all"
              ? "bg-brand-purple-600 text-white border-brand-purple-600"
              : "bg-white text-gray-700 hover:bg-gray-50"
          )}
        >
          All ({items.length})
        </button>
        {(Object.entries(CATEGORY_CONFIG) as [NotificationCategory, typeof CATEGORY_CONFIG.booking][]).map(
          ([key, cfg]) => {
            const count = items.filter((n) => n.category === key).length;
            return (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium transition-colors border flex items-center gap-1.5",
                  filter === key
                    ? "bg-brand-purple-600 text-white border-brand-purple-600"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                )}
              >
                <cfg.icon className="h-3.5 w-3.5" />
                {cfg.label} ({count})
              </button>
            );
          }
        )}
      </div>

      {/* Notification list */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-16 text-center">
          <Bell className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-3 text-sm font-semibold text-gray-600">No notifications</p>
          <p className="text-sm text-gray-400">
            {showUnreadOnly
              ? "No unread notifications. Try showing all."
              : "You'll see booking confirmations, reminders, and updates here."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((n) => (
            <NotificationItem key={n.id} notification={n} />
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationItem({ notification: n }: { notification: AppNotification }) {
  const cfg = CATEGORY_CONFIG[n.category];
  const borderColor = KIND_COLORS[n.kind] ?? "border-l-gray-300";
  const Icon = cfg.icon;

  return (
    <div
      className={cn(
        "relative flex gap-4 rounded-xl border-l-4 bg-white p-4 shadow-sm transition-all hover:shadow-md",
        borderColor,
        !n.read && "bg-brand-purple-50/50"
      )}
    >
      {/* Whole-card click target for server-pushed notifications (e.g. admin
          broadcasts) carrying a live URL — avoids nesting interactive elements. */}
      {n.url && <a href={n.url} className="absolute inset-0 z-0" aria-label={n.title} />}
      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white", cfg.color)}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className={cn("text-sm font-semibold", !n.read ? "text-gray-900" : "text-gray-600")}>
              {n.title}
            </p>
            {n.description && (
              <p className="mt-0.5 text-xs text-gray-500">{n.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] text-gray-400">{timeAgoShort(n.createdAt)}</span>
            {!n.read && <span className="h-2 w-2 rounded-full bg-brand-purple-500" />}
          </div>
        </div>
      </div>
    </div>
  );
}
