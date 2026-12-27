import mongoose from "mongoose";
import { MONGO_URI } from "./config.js";

const RETRY_MS = 10_000;

export const isDbConnected = () => mongoose.connection.readyState === 1;

export async function connectDb() {
  if (!MONGO_URI) {
    console.warn("MONGO_URI is empty: the server is running without a database.");
    return;
  }
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10_000 });
    console.log("MongoDB connected");
  } catch (err) {
    // Log only the error type: the full message can contain parts of the connection string.
    console.error(`MongoDB connection failed (${err.name}). Check the username, password and Atlas Network Access.`);
    // Mongoose does not retry a failed first connection by itself.
    setTimeout(connectDb, RETRY_MS);
  }
}
