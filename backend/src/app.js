import express from "express";
import cors from "cors";
import { CLIENT_URLS } from "./config.js";
import { isDbConnected } from "./db.js";
import { errorHandler, notFound } from "./errors.js";

export const app = express();

app.disable("x-powered-by");
app.use(cors({ origin: CLIENT_URLS }));
app.use(express.json({ limit: "100kb" })); // images use multipart, so JSON stays small

// Answers 200 even without a database, so we can tell "server down" from "database down".
app.get("/health", (req, res) => {
  res.json({ status: "ok", database: isDbConnected() ? "connected" : "disconnected" });
});

// These two must stay last: they catch whatever the routes above did not handle.
app.use(notFound);
app.use(errorHandler);
