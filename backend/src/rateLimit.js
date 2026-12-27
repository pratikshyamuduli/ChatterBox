import { HttpError } from "./errors.js";

// Allows `max` requests per visitor in each time window. Counts live in memory, which is
// enough for one server: they reset on restart and are not shared between servers.
export function rateLimit({ max, windowMs }) {
  const visitors = new Map(); // ip -> { count, resetAt }

  // Forget old visitors so the map can't grow forever. unref: don't keep the process alive for this.
  setInterval(() => {
    const now = Date.now();
    for (const [ip, visit] of visitors) if (visit.resetAt <= now) visitors.delete(ip);
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    let visit = visitors.get(req.ip);
    if (!visit || visit.resetAt <= now) {
      visit = { count: 0, resetAt: now + windowMs };
      visitors.set(req.ip, visit);
    }
    visit.count += 1;
    if (visit.count > max) {
      res.set("Retry-After", String(Math.ceil((visit.resetAt - now) / 1000)));
      throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.");
    }
    next();
  };
}
