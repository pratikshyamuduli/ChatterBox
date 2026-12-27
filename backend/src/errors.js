// Throw this anywhere in a route to send a clear message with the right status code.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function notFound(req, res, next) {
  next(new HttpError(404, "Route not found"));
}

function describe(err) {
  if (err instanceof HttpError) return [err.status, err.message];
  if (err.type === "entity.too.large") return [413, "That request is too large"];
  if (err.type === "entity.parse.failed") return [400, "The request is not valid JSON"];
  if (err.name === "ValidationError") return [400, Object.values(err.errors)[0]?.message || "Invalid data"];
  if (err.name === "CastError") return [400, "Invalid id"];
  if (err.status >= 400 && err.status < 500) return [err.status, "Bad request"];
  return [500, "Something went wrong. Please try again."];
}

// Database errors can mention the server address, so only their type is logged.
function logError(err) {
  if (/^Mongo/.test(err.name)) console.error("Database error:", err.name, err.code ?? "");
  else console.error(err);
}

// Express knows this is an error handler because it takes four arguments.
// Express 5 also sends errors from async routes here, so routes need no try/catch.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const [status, message] = describe(err);
  if (status >= 500) logError(err); // details stay on the server, never sent to the client
  res.status(status).json({ message });
}
