"use client";
import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore, type NotificationCategory, type NotificationKind } from "@/store/notificationStore";

interface ServerNotification {
  id: string;
  title: string;
  body: string;
  category: string;
  kind: string;
  url: string | null;
  read: boolean;
  createdAt: string;
}

/**
 * Fetches this account's server-pushed notifications (currently: admin
 * broadcasts) and merges them into the local notification store, so they
 * show up alongside the socket-only ones (booking updates) that never had a
 * server row. Call once from each notifications page (client + parlour).
 * Live updates while the tab stays open come separately, over the socket
 * (see useSocket's "notification:new" handler) — this covers what arrived
 * since the last time this account had the app open.
 */
export function useSyncServerNotifications() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hydrate = useNotificationStore((s) => s.hydrate);

  const { data } = useQuery<ServerNotification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data } = await notificationsApi.list();
      return data;
    },
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!data) return;
    hydrate(
      data.map((n) => ({
        id: n.id,
        title: n.title,
        description: n.body,
        category: (n.category as NotificationCategory) || "system",
        kind: (n.kind as NotificationKind) || "info",
        url: n.url ?? undefined,
        read: n.read,
        createdAt: new Date(n.createdAt).getTime(),
      }))
    );
  }, [data, hydrate]);
}

/** Persists "mark all read" server-side too, so it stays read next time this syncs. */
export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}
