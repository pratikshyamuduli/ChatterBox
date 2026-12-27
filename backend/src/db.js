import mongoose from "mongoose";
import { MONGO_URI } from "./config.js";
import { Post, User } from "./models.js";

const RETRY_MS = 10_000;
// Set here because Atlas connection strings leave the name out, and MongoDB would then use "test".
const DB_NAME = "chatterbox";

export const isDbConnected = () => mongoose.connection.readyState === 1;

export async function connectDb() {
  if (!MONGO_URI) {
    console.warn("MONGO_URI is empty: the server is running without a database.");
    return;
  }
  try {
    await mongoose.connect(MONGO_URI, { dbName: DB_NAME, serverSelectionTimeoutMS: 10_000 });
    // The unique indexes are what really stop duplicate accounts, so make sure they exist.
    await Promise.all([User.createIndexes(), Post.createIndexes()]);
    console.log("MongoDB connected");
  } catch (err) {
    // Log only the error type: the full message can contain parts of the connection string.
    console.error(`MongoDB connection failed (${err.name}). Check the username, password and Atlas Network Access.`);
    // Mongoose does not retry a failed first connection by itself.
    setTimeout(connectDb, RETRY_MS);
  }
}
