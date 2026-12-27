import http from "node:http";
import { app } from "./app.js";
import { PORT } from "./config.js";
import { connectDb } from "./db.js";

// A plain HTTP server (instead of app.listen) so Socket.IO can share it in the chat stage.
const server = http.createServer(app);

server.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
connectDb();
