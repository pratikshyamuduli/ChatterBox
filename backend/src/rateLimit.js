import { HttpError } from "./errors.js";

// Allows `max` FAILED requests per visitor in each time window. Successful ones are free, because
// many real people can share one address (an office, a college, or a proxy in front of the server).
// Counts live in memory: enough for one server, and they reset on restart.
export function rateLimit({ max, windowMs }) {
  const visitors = new Map(); // ip -> { failures, resetAt }

  // Forget old visitors so the map can't grow forever. unref: don't keep the process alive for this.
  setInterval(() => {
    const now = Date.now();
    for (const [ip, visit] of visitors) if (visit.resetAt <= now) visitors.delete(ip);
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    let visit = visitors.get(req.ip);
    if (!visit || visit.resetAt <= now) {
      visit = { failures: 0, resetAt: now + windowMs };
      visitors.set(req.ip, visit);
    }
    if (visit.failures >= max) {
      res.set("Retry-After", String(Math.ceil((visit.resetAt - now) / 1000)));
      throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.");
    }
    // Count it as a failure now and take it back if it works out. Waiting for the result
    // instead would let someone send hundreds of guesses at the same moment.
    visit.failures += 1;
    res.on("finish", () => {
      const visitorFailed = res.statusCode >= 400 && res.statusCode < 500;
      if (!visitorFailed) visit.failures -= 1;
    });
    next();
  };
}
