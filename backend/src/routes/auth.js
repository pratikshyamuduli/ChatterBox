import { Router } from "express";
import bcrypt from "bcryptjs";
import { blockDemo, createToken, requireAuth } from "../auth.js";
import { HttpError } from "../errors.js";
import { verifyGoogleToken } from "../google.js";
import { User } from "../models.js";
import { toOwnProfile } from "../people.js";
import { rateLimit } from "../rateLimit.js";
import { readEmail, readNewPassword, readUsername } from "../validate.js";

const HASH_ROUNDS = 10;
// Compared when the email is unknown or has no password, so every failed login takes the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", HASH_ROUNDS);

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const newLimiter = () => rateLimit({ max: 20, windowMs: FIFTEEN_MINUTES });

const EMAIL_IN_USE =
  "This email already has an account. Log in with your password, then choose Connect Google in Edit profile.";
const GOOGLE_IN_USE = "This Google account is already connected to another ChatterBox account";

export const authRouter = Router();

async function createUser(details) {
  try {
    return await User.create(details);
  } catch (err) {
    // 11000 = unique index conflict. Relying on the index also covers two signups at the same moment.
    if (err.code !== 11000) throw err;
    if (err.keyPattern?.googleId) throw new HttpError(409, GOOGLE_IN_USE);
    throw new HttpError(409, err.keyPattern?.email ? "That email is already registered" : "That username is taken");
  }
}

const sendSession = (res, status, user) =>
  res.status(status).json({ token: createToken(user), user: toOwnProfile(user) });

authRouter.post("/signup", newLimiter(), async (req, res) => {
  const username = readUsername(req.body?.username);
  const email = readEmail(req.body?.email);
  const passwordHash = await bcrypt.hash(readNewPassword(req.body?.password), HASH_ROUNDS);
  sendSession(res, 201, await createUser({ username, email, passwordHash }));
});

authRouter.post("/login", newLimiter(), async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    throw new HttpError(400, "Enter your email and password");
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash +googleId").lean();
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  // One message for every case, so nobody can find out which emails have accounts or use Google.
  if (!user?.passwordHash || !matches) throw new HttpError(401, "Wrong email or password");
  sendSession(res, 200, user);
});

// Log in or sign up with Google. A new person has no username yet, so the first call answers
// `needsUsername`, and the app calls again with the same token and the chosen username.
authRouter.post("/google", newLimiter(), async (req, res) => {
  const { googleId, email, name } = await verifyGoogleToken(req.body?.credential);

  const known = await User.findOne({ googleId }).select("+googleId").lean();
  if (known) return sendSession(res, 200, known);
  // Never connect by email alone. The person has to prove they own the old account by logging in.
  if (await User.exists({ email })) throw new HttpError(409, EMAIL_IN_USE);
  if (req.body.username === undefined) return res.json({ needsUsername: true });

  const username = readUsername(req.body.username);
  sendSession(res, 201, await createUser({ username, email, googleId, name }));
});

// Connect Google to the account I am logged in to.
authRouter.post("/google/connect", requireAuth, blockDemo, newLimiter(), async (req, res) => {
  const { googleId } = await verifyGoogleToken(req.body?.credential);
  if (req.me.googleId && req.me.googleId !== googleId) {
    throw new HttpError(409, "Your account is already connected to a different Google account");
  }
  try {
    // The filter repeats the check above, in case two requests arrive together.
    await User.updateOne({ _id: req.me._id, googleId: { $in: [null, googleId] } }, { $set: { googleId } });
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, GOOGLE_IN_USE);
    throw err;
  }
  res.json({ user: toOwnProfile({ ...req.me, googleId }) });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: toOwnProfile(req.me) });
});
