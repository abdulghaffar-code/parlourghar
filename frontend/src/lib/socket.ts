import { io, type Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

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
