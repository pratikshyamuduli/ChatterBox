import jwt from "jsonwebtoken";
import { DEMO_EMAIL, JWT_SECRET } from "./config.js";
import { HttpError } from "./errors.js";
import { User } from "./models.js";

export const createToken = (user) => jwt.sign({ sub: String(user._id) }, JWT_SECRET, { expiresIn: "7d" });

// Returns the token's owner, or null if the token is missing, fake or expired.
// Used for normal requests and for Socket.IO connections.
export async function findUserByToken(token) {
  if (typeof token !== "string" || !token) return null;

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  // Load the user every time, so a token stops working if the account is gone.
  return User.findById(payload.sub).select("username email createdAt name headline bio avatarUrl googleId").lean();
}

function findUser(req) {
  const [type, token] = (req.headers.authorization || "").split(" ");
  return type === "Bearer" ? findUserByToken(token) : null;
}

export async function requireAuth(req, res, next) {
  req.me = await findUser(req);
  if (!req.me) throw new HttpError(401, "Please log in to continue");
  next();
}

// Everyone knows the demo password, so one visitor must not change the account for all the others.
// Goes after requireAuth, and before anything is uploaded or saved.
export function blockDemo(req, res, next) {
  if (req.me.email === DEMO_EMAIL) {
    throw new HttpError(403, "The demo account can't be edited. Create your own account to try this.");
  }
  next();
}

// For public pages: guests are welcome, but logged-in users get extra details.
export async function optionalAuth(req, res, next) {
  req.me = await findUser(req);
  next();
}
