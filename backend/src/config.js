import path from "node:path";
import dotenv from "dotenv";

// Locally the values come from backend/.env. On Render they come from the dashboard.
dotenv.config({ path: path.join(import.meta.dirname, "../.env"), quiet: true });

export const PORT = process.env.PORT || 5000;
export const MONGO_URI = process.env.MONGO_URI || "";
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || ""; // empty = Google sign-in is off
// Its password is public, so its profile is locked. See blockDemo in auth.js.
export const DEMO_EMAIL = "demo@example.com";
export const JWT_SECRET = process.env.JWT_SECRET || "";

// "https://a.com/, http://b.com" -> ["https://a.com", "http://b.com"]
// Browsers send origins without a trailing slash, so we remove it to avoid a mismatch.
export const CLIENT_URLS = (process.env.CLIENT_URLS || "")
  .split(",")
  .map((url) => url.trim().replace(/\/+$/, ""))
  .filter(Boolean);
