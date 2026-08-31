import { io, type Socket } from "socket.io-client";

// Deliberately NOT proxied through this app's own /api/* like api-client.ts
// now is (see its resolveApiUrl()) — Socket.io needs a persistent WebSocket
// connection, which Vercel's rewrite proxy isn't a reliable way to relay to
// an external origin. This still calls the API's own domain directly, so
// the socket handshake's httpOnly auth cookie needs SameSite=None there —
// on a browser that refuses that (see the comment in api-client.ts), the
// socket simply won't authenticate. That only degrades real-time features
// (live notifications, live open/closed status) for that visitor; it does
// not block login or any REST-backed feature, which is what the /api proxy
// above actually fixes.
function resolveSocketUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== "undefined") return `http://${window.location.hostname}:3004`;
  return "http://localhost:3004";
}

const SOCKET_URL = resolveSocketUrl();

let socket: Socket | null = null;

/**
 * Lazily create a single shared Socket.io connection. Auth now rides on the
 * httpOnly pg_access_token cookie (same one the REST API uses), which the
 * browser sends automatically on the handshake — JavaScript never touches a
 * token. Auto-reconnects; the server keeps the authenticated socket alive
 * across silent token refreshes.
 */
export function getSocket(): Socket {
  if (socket) return socket;

  socket = io(SOCKET_URL, {
    withCredentials: true,
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    autoConnect: true,
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
