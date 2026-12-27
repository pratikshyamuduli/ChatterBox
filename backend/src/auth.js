import jwt from "jsonwebtoken";
import { JWT_SECRET } from "./config.js";
import { HttpError } from "./errors.js";
import { User } from "./models.js";

export const createToken = (user) => jwt.sign({ sub: String(user._id) }, JWT_SECRET, { expiresIn: "7d" });

// Returns the logged-in user, or null if the token is missing, fake or expired.
async function findUser(req) {
  const [type, token] = (req.headers.authorization || "").split(" ");
  if (type !== "Bearer" || !token) return null;

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  // Load the user every time, so a token stops working if the account is gone.
  return User.findById(payload.sub).select("username email createdAt").lean();
}

export async function requireAuth(req, res, next) {
  req.me = await findUser(req);
  if (!req.me) throw new HttpError(401, "Please log in to continue");
  next();
}

// For public pages: guests are welcome, but logged-in users get extra details.
export async function optionalAuth(req, res, next) {
  req.me = await findUser(req);
  next();
}
