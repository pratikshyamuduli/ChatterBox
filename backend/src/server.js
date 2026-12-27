import http from "node:http";
import { app } from "./app.js";
import { JWT_SECRET, PORT } from "./config.js";
import { connectDb } from "./db.js";
import { startRealtime } from "./realtime.js";

// Without a secret nobody could log in, so stop now with a clear reason.
if (!JWT_SECRET) {
  console.error("JWT_SECRET is empty. Add it to backend/.env or the Render dashboard.");
  process.exit(1);
}

// A plain HTTP server (instead of app.listen) so Socket.IO can share it for chat.
const server = http.createServer(app);
startRealtime(server);

server.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
connectDb();
