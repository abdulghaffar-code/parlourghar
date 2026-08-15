"use client";
import { useSocket } from "@/hooks/useSocket";
import { useSyncServerNotifications } from "@/hooks/useNotifications";

/**
 * Mounts the app-wide real-time socket connection for the logged-in user.
 * Renders nothing — it just keeps the socket alive and caches fresh.
 */
export function RealtimeBridge() {
  useSocket();
  // So the bell badge's unread count is right immediately on login, not
  // only after the user actually opens the notifications page.
  useSyncServerNotifications();
  return null;
}
