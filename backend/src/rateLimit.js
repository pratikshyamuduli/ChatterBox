import { HttpError } from "./errors.js";

// Allows `max` requests per key in each time window. By default the key is the visitor's address
// and only FAILED requests count, because many real people can share one address (an office,
// a college, or a proxy in front of the server). Set countAll to count every request.
// Counts live in memory: enough for one server, and they reset on restart.
export function rateLimit({
  max,
  windowMs,
  countAll = false,
  keyOf = (req) => req.ip,
  message = "Too many attempts. Please wait a few minutes and try again.",
}) {
  const visitors = new Map(); // key -> { count, resetAt }

  // Forget old visitors so the map can't grow forever. unref: don't keep the process alive for this.
  setInterval(() => {
    const now = Date.now();
    for (const [key, visit] of visitors) if (visit.resetAt <= now) visitors.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    const key = keyOf(req);
    let visit = visitors.get(key);
    if (!visit || visit.resetAt <= now) {
      visit = { count: 0, resetAt: now + windowMs };
      visitors.set(key, visit);
    }
    if (visit.count >= max) {
      res.set("Retry-After", String(Math.ceil((visit.resetAt - now) / 1000)));
      throw new HttpError(429, message);
    }
    // Count it now and take it back if it should not count. Waiting for the result
    // instead would let someone send hundreds of requests at the same moment.
    visit.count += 1;
    res.on("finish", () => {
      const visitorFailed = res.statusCode >= 400 && res.statusCode < 500;
      if (!countAll && !visitorFailed) visit.count -= 1;
    });
    next();
  };
}
