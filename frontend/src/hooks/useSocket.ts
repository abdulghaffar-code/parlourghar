"use client";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { useToastStore } from "@/store/toastStore";
import { useNotificationStore } from "@/store/notificationStore";
import { useReviewPromptStore } from "@/store/reviewPromptStore";
import { getSocket, disconnectSocket } from "@/lib/socket";

interface BookingEventPayload {
  id: string;
  bookingRef?: string;
  status?: string;
  salon?: { id?: string; slug?: string; name?: string; phone?: string; whatsapp?: string } | null;
  client?: { name?: string } | null;
  services?: { service?: { name?: string } }[];
}

interface SalonStatusPayload {
  salonId: string;
  isAcceptingBookings: boolean;
}

interface ReviewModeratedPayload {
  salonId: string;
}

interface ServerNotificationPayload {
  id: string;
  title: string;
  body: string;
  category?: string;
  kind?: string;
  url?: string | null;
  read: boolean;
  createdAt: string;
}

/**
 * Connects a single authenticated Socket.io connection for the logged-in user
 * and keeps TanStack Query caches fresh as real-time events arrive.
 * Safe to mount app-wide — it no-ops when unauthenticated and server-side rooms
 * ensure each user only receives events meant for them.
 */
export function useSocket() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  // Tracked separately from isAuthenticated: logging straight from one
  // account into another (no logout in between — e.g. re-submitting the
  // login form while already signed in) never toggles isAuthenticated at
  // all, so an effect keyed only on that boolean would never re-run and the
  // OLD socket — still connected and still joined to the previous account's
  // private "user:{id}" room — kept delivering their booking/notification/
  // review events to whoever is now looking at the screen. Depending on the
  // actual id forces a real disconnect+reconnect (fresh cookie handshake)
  // on every account change, not just on/off.
  const userId = useAuthStore((s) => s.user?.id);
  const qc = useQueryClient();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocket();
      setConnected(false);
      return;
    }

    // Always start from a clean connection for whoever is signed in now.
    disconnectSocket();
    const socket = getSocket();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    // New booking → refresh owner's booking views + notify
    const onBookingNew = (booking: BookingEventPayload) => {
      qc.invalidateQueries({ queryKey: ["merchant-bookings"] });
      qc.invalidateQueries({ queryKey: ["today-schedule"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });

      const clientName = booking.client?.name ?? "A client";
      const serviceName = booking.services?.[0]?.service?.name;
      useToastStore.getState().push({
        variant: "success",
        title: "New booking received",
        description: serviceName ? `${clientName} · ${serviceName}` : clientName,
      });
      useNotificationStore.getState().add({
        title: "New booking received",
        description: booking.bookingRef ? `${clientName} · ${booking.bookingRef}` : clientName,
        category: "booking",
        kind: "success",
      });
    };

    // Owner changed a booking's status → refresh client's "my bookings" + notify
    const onBookingStatus = (booking: BookingEventPayload) => {
      qc.invalidateQueries({ queryKey: ["bookings", "my"] });

      const salonName = booking.salon?.name ?? "Your salon";
      const status = (booking.status ?? "updated").toLowerCase();
      const confirmed = status === "confirmed";
      useToastStore.getState().push({
        variant: status === "cancelled" ? "warning" : "info",
        title: confirmed ? "Booking confirmed! 🎉" : `Booking ${status}`,
        description: booking.bookingRef ? `${salonName} · ${booking.bookingRef}` : salonName,
        href: "/appointments",
        // Accepted — surface the salon's contact number + WhatsApp right here
        // so the client can reach out immediately, not just from the card.
        phone: confirmed ? booking.salon?.phone : undefined,
        whatsapp: confirmed ? booking.salon?.whatsapp : undefined,
      });
      useNotificationStore.getState().add({
        title: `Booking ${status}`,
        description: salonName,
        category: "booking",
        kind: status === "cancelled" ? "info" : "success",
      });

      // Completed — prompt the client to leave a review right away, unless
      // they already dismissed ("Maybe Later") or reviewed this exact
      // booking earlier — otherwise a re-delivered event (e.g. the socket
      // reconnecting and replaying the last status) reopened the popup for
      // a booking the client had already answered.
      if (
        status === "completed" &&
        booking.salon?.id &&
        booking.salon.slug &&
        !useReviewPromptStore.getState().dismissedBookingIds.includes(booking.id)
      ) {
        useReviewPromptStore.getState().open({
          bookingId: booking.id,
          salonId: booking.salon.id,
          salonName,
          salonSlug: booking.salon.slug,
        });
      }
    };

    // Booking cancelled by client → refresh owner's booking views
    const onBookingCancelled = () => {
      qc.invalidateQueries({ queryKey: ["merchant-bookings"] });
      qc.invalidateQueries({ queryKey: ["today-schedule"] });
    };

    // Salon toggled accepting-bookings → patch live map cache (no refetch needed)
    const onSalonStatus = (payload: SalonStatusPayload) => {
      qc.setQueriesData<Record<string, unknown>[]>({ queryKey: ["salons", "nearby"] }, (old) => {
        if (!Array.isArray(old)) return old;
        return old.map((s) =>
          s.id === payload.salonId ? { ...s, isAcceptingBookings: payload.isAcceptingBookings } : s
        );
      });
    };

    // Admin hid/unhid/deleted a review → drop it live everywhere it's shown
    // to this (authenticated) session: the salon's public review list, the
    // parlour owner's own reviews tab, and the client's "my reviews" history.
    const onReviewModerated = (payload: ReviewModeratedPayload) => {
      qc.invalidateQueries({ queryKey: ["salon-reviews", payload.salonId] });
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["my-reviews"] });
    };

    // Server-pushed notification (currently: admin broadcasts) — deliver it
    // live instead of waiting for the next /notifications page load.
    const onNotificationNew = (n: ServerNotificationPayload) => {
      useNotificationStore.getState().add({
        id: n.id,
        title: n.title,
        description: n.body,
        category: (n.category as any) ?? "system",
        kind: (n.kind as any) ?? "info",
        url: n.url ?? undefined,
        read: n.read,
        createdAt: new Date(n.createdAt).getTime(),
      });
      useToastStore.getState().push({
        variant: "info",
        title: n.title,
        description: n.body,
        href: n.url ?? undefined,
      });
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("booking:new", onBookingNew);
    socket.on("booking:status", onBookingStatus);
    socket.on("booking:cancelled", onBookingCancelled);
    socket.on("salon:status", onSalonStatus);
    socket.on("review:moderated", onReviewModerated);
    socket.on("notification:new", onNotificationNew);

    if (socket.connected) setConnected(true);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("booking:new", onBookingNew);
      socket.off("booking:status", onBookingStatus);
      socket.off("booking:cancelled", onBookingCancelled);
      socket.off("salon:status", onSalonStatus);
      socket.off("review:moderated", onReviewModerated);
      socket.off("notification:new", onNotificationNew);
    };
  }, [isAuthenticated, userId, qc]);

  return { connected };
}
