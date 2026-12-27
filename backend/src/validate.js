import { HttpError } from "./errors.js";

// Every check accepts strings only. An object such as {"$ne": null} is refused here,
// so it can never reach a database query.

export function readText(value, { max, label, required = false }) {
  if (value !== undefined && typeof value !== "string") throw new HttpError(400, `${label} must be text`);
  // Forms with files send each line break as two characters. Count and store it as one.
  const text = (value ?? "").replace(/\r\n/g, "\n").trim();
  if (required && !text) throw new HttpError(400, `${label} can't be empty`);
  if (text.length > max) throw new HttpError(400, `${label} can be up to ${max} characters`);
  return text;
}

// For one-line fields: line breaks and repeated spaces become one space.
export function readLine(value, options) {
  return readText(typeof value === "string" ? value.replace(/\s+/g, " ") : value, options);
}

export function readUsername(value) {
  const username = typeof value === "string" ? value.trim() : "";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    throw new HttpError(400, "Username must be 3 to 20 letters, numbers or underscores");
  }
  return username.toLowerCase();
}

export function readEmail(value) {
  const email = typeof value === "string" ? value.trim() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "Enter a valid email address");
  }
  return email.toLowerCase();
}

export function readNewPassword(value) {
  if (typeof value !== "string" || value.length < 8) {
    throw new HttpError(400, "Password must be at least 8 characters");
  }
  // bcrypt ignores everything after 72 bytes, so refuse it instead of silently cutting it.
  if (Buffer.byteLength(value) > 72) throw new HttpError(400, "Password is too long");
  return value;
}

export function readId(value) {
  if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) throw new HttpError(400, "Invalid id");
  return value;
}

// Express runs this for every route that has ":id" in its path.
export function checkIdParam(req, res, next, id) {
  readId(id);
  next();
}
