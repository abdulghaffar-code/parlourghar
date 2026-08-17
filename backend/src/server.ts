import "dotenv/config";
import { createServer } from "http";
import { app } from "./app";
import { initRealtime } from "./realtime/io";

// Cloud hosts (Railway, Render, etc.) inject PORT; fall back to API_PORT locally.
const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3004);

const httpServer = createServer(app);
initRealtime(httpServer);

// Bind 0.0.0.0 so the container is reachable from outside (required by most hosts).
httpServer.listen(port, "0.0.0.0", () => {
  console.log(`Findparlour API running on port ${port}`);
  console.log(`Socket.io real-time layer attached`);
});
