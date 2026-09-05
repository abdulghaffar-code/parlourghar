import type { Server as HttpServer } from "http";
import { Server as SocketServer, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { ACCESS_COOKIE, parseCookies } from "../lib/cookies";
import { sendPushToUser } from "./push";

/**
 * Real-time layer (Socket.io).
 *
 * Rooms:
 *  - user:{userId}   → every authenticated user (personal channel)
 *  - salon:{salonId} → the salon a SALON_OWNER owns
 *  - admins          → ADMIN / SUPER_ADMIN
 *  - map             → any authenticated socket (public live map feed)
 *
 * Sockets are additive: REST responses are unchanged. Emit helpers below are
 * safe to call even before init (they no-op if io isn't ready), so services can
 * import them freely without worrying about boot order or test environments.
 */

let io: SocketServer | null = null;

interface SocketUser {
  id: string;
  role: string;
  email: string;
}

// Augment the socket with the authenticated user resolved in the handshake
type AuthedSocket = Socket & { data: { user?: SocketUser } };

export function initRealtime(httpServer: HttpServer): SocketServer {
  const corsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",")
    : ["http://localhost:3000"];

  io = new SocketServer(httpServer, {
    cors: { origin: corsOrigins, credentials: true },
  });

  // JWT auth — same access token as the REST API. The web app carries it in
  // the httpOnly pg_access_token cookie (sent automatically on the
  // handshake); native clients have no cookie jar, so they instead pass it
  // explicitly via `io(url, { auth: { token } })`, read here as a fallback.
  io.use(async (socket: AuthedSocket, next) => {
    try {
      const token =
        parseCookies(socket.handshake.headers.cookie)[ACCESS_COOKIE] ??
        (socket.handshake.auth?.token as string | undefined);
      if (!token) return next(new Error("unauthorized"));

      const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET ?? "fallback_secret") as {
        sub: string;
        email: string;
        role: string;
      };

      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, role: true },
      });
      if (!user) return next(new Error("unauthorized"));

      socket.data.user = { id: user.id, role: user.role, email: payload.email };
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", async (socket: AuthedSocket) => {
    const user = socket.data.user;
    if (!user) return socket.disconnect(true);

    // Personal + public map channels for everyone authenticated
    socket.join(`user:${user.id}`);
    socket.join("map");

    if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
      socket.join("admins");
    }

    // Salon owners also listen on their salon room
    if (user.role === "SALON_OWNER") {
      const salon = await prisma.salon.findUnique({
        where: { ownerId: user.id },
        select: { id: true },
      });
      if (salon) socket.join(`salon:${salon.id}`);
    }
  });

  return io;
}

export function getIO(): SocketServer | null {
  return io;
}

// ─── Typed emit helpers (no-op until initRealtime runs) ────────────────────────

export function emitBookingNew(salonId: string, booking: unknown) {
  io?.to(`salon:${salonId}`).emit("booking:new", booking);
}

export function emitBookingStatus(clientId: string, booking: unknown) {
  io?.to(`user:${clientId}`).emit("booking:status", booking);

  // Push notification alongside the live socket event — reaches the client
  // even when the app is backgrounded/closed, which the socket alone can't.
  const b = booking as { status?: string; bookingRef?: string; salon?: { name?: string } };
  const status = (b.status ?? "updated").toLowerCase();
  void sendPushToUser(clientId, {
    title: status === "confirmed" ? "Booking confirmed! 🎉" : `Booking ${status}`,
    body: b.salon?.name ? `${b.salon.name}${b.bookingRef ? ` · ${b.bookingRef}` : ""}` : "Tap to view your booking.",
    data: { url: "/(client)/(tabs)/appointments" },
  });
}

export function emitBookingCancelled(salonId: string, booking: unknown) {
  io?.to(`salon:${salonId}`).emit("booking:cancelled", booking);
}

export function emitSalonStatus(payload: { salonId: string; isAcceptingBookings: boolean }) {
  io?.to("map").emit("salon:status", payload);
}

// Admin hid/unhid/deleted a review — broadcast to every connected client so
// public-facing review lists (salon page, homepage, the salon owner's own
// dashboard, the reviewing client's history) drop it live instead of on next
// reload. "map" reaches every authenticated socket, same as salon:status.
export function emitReviewModerated(payload: { salonId: string }) {
  io?.to("map").emit("review:moderated", payload);
}

// A server-pushed notification landed for this user (e.g. an admin
// broadcast) — deliver it live to anyone with the app open right now,
// alongside the row already sitting in the DB for anyone who isn't.
export function emitNotificationNew(userId: string, notification: unknown) {
  io?.to(`user:${userId}`).emit("notification:new", notification);

  const n = notification as { title?: string; body?: string; url?: string | null };
  void sendPushToUser(userId, {
    title: n.title ?? "New notification",
    body: n.body ?? "",
    data: { url: n.url ?? undefined },
  });
}
