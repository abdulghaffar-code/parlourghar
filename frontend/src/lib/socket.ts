import { io, type Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

let socket: Socket | null = null;

/**
 * Lazily create a single shared Socket.io connection authenticated with the
 * given JWT access token. Auto-reconnects. If the token changes, the old
 * socket is torn down and a fresh one is created.
 */
export function getSocket(token: string): Socket {
  if (socket && socket.auth && (socket.auth as { token?: string }).token === token) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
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
