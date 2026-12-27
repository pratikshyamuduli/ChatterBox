import express from "express";
import cors from "cors";
import { CLIENT_URLS } from "./config.js";
import { isDbConnected } from "./db.js";
import { errorHandler, notFound } from "./errors.js";
import { authRouter } from "./routes/auth.js";
import { chatRouter } from "./routes/chat.js";
import { postsRouter } from "./routes/posts.js";
import { usersRouter } from "./routes/users.js";

export const app = express();

app.disable("x-powered-by");
// On Render every request arrives through a proxy, so the visitor's real address is in a header.
// Render sets RENDER=true. Anywhere else that header could be faked, so it is ignored.
app.set("trust proxy", process.env.RENDER === "true");
app.use(cors({ origin: CLIENT_URLS }));
app.use(express.json({ limit: "100kb" })); // images use multipart, so JSON stays small

// Answers 200 even without a database, so we can tell "server down" from "database down".
app.get("/health", (req, res) => {
  res.json({ status: "ok", database: isDbConnected() ? "connected" : "disconnected" });
});

app.use("/api/auth", authRouter);
app.use("/api/posts", postsRouter);
app.use("/api/users", usersRouter);
app.use("/api/chat", chatRouter);

// These two must stay last: they catch whatever the routes above did not handle.
app.use(notFound);
app.use(errorHandler);
