import { Router } from "express";
import bcrypt from "bcryptjs";
import { createToken, requireAuth } from "../auth.js";
import { HttpError } from "../errors.js";
import { User } from "../models.js";
import { rateLimit } from "../rateLimit.js";
import { readEmail, readNewPassword, readUsername } from "../validate.js";

const HASH_ROUNDS = 10;
// Compared when the email is unknown, so both kinds of failed login take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", HASH_ROUNDS);

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const newLimiter = () => rateLimit({ max: 20, windowMs: FIFTEEN_MINUTES });

// Only ever sent to the account's owner, so the email is safe to include.
const toOwnProfile = ({ _id, username, email, createdAt }) => ({ _id, username, email, createdAt });

export const authRouter = Router();

authRouter.post("/signup", newLimiter(), async (req, res) => {
  const username = readUsername(req.body?.username);
  const email = readEmail(req.body?.email);
  const passwordHash = await bcrypt.hash(readNewPassword(req.body?.password), HASH_ROUNDS);

  let user;
  try {
    user = await User.create({ username, email, passwordHash });
  } catch (err) {
    // 11000 = unique index conflict. Relying on the index also covers two signups at the same moment.
    if (err.code !== 11000) throw err;
    throw new HttpError(409, err.keyPattern?.email ? "That email is already registered" : "That username is taken");
  }
  res.status(201).json({ token: createToken(user), user: toOwnProfile(user) });
});

authRouter.post("/login", newLimiter(), async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    throw new HttpError(400, "Enter your email and password");
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash").lean();
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  // One message for both cases, so nobody can find out which emails have accounts.
  if (!user || !matches) throw new HttpError(401, "Wrong email or password");
  res.json({ token: createToken(user), user: toOwnProfile(user) });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: toOwnProfile(req.me) });
});
