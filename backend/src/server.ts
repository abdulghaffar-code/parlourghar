import "dotenv/config";
import { createServer } from "http";
import { app } from "./app";
import { initRealtime } from "./realtime/io";

// Local dev sets API_PORT=3004 explicitly (see backend/.env) — honor that
// over a bare PORT, since dev tooling (concurrently, this repo's preview
// harness) can inherit/inject a PORT meant for a *different* process (e.g.
// the frontend's 3000) into this one's environment too. Cloud hosts
// (Railway, Render, etc.) only ever inject PORT, never API_PORT, so
// deployed behavior is unchanged — it just falls through to PORT there.
const port = Number(process.env.API_PORT ?? process.env.PORT ?? 3004);

const httpServer = createServer(app);
initRealtime(httpServer);

// Bind 0.0.0.0 so the container is reachable from outside (required by most hosts).
httpServer.listen(port, "0.0.0.0", () => {
  console.log(`Findparlour API running on port ${port}`);
  console.log(`Socket.io real-time layer attached`);
});
