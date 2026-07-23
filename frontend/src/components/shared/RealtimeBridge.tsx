"use client";
import { useSocket } from "@/hooks/useSocket";

/**
 * Mounts the app-wide real-time socket connection for the logged-in user.
 * Renders nothing — it just keeps the socket alive and caches fresh.
 */
export function RealtimeBridge() {
  useSocket();
  return null;
}
