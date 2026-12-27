import { Router } from "express";
import { optionalAuth, requireAuth } from "../auth.js";
import { HttpError } from "../errors.js";
import { Post, User } from "../models.js";
import { getUserPosts, toClientPost } from "../postQueries.js";
import { checkIdParam, readId, readText } from "../validate.js";

const USER_GONE = "This user does not exist";

export const usersRouter = Router();
usersRouter.param("id", checkIdParam);

// Find people to chat with: GET /api/users?search=may
usersRouter.get("/", requireAuth, async (req, res) => {
  const search = readText(req.query.search, { max: 20, label: "Search" }).toLowerCase();
  if (!search) return res.json({ users: [] });
  // Escape special characters, so the text is matched as it is and not run as a pattern.
  const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const users = await User.find({ username: pattern, _id: { $ne: req.me._id } })
    .select("username").sort({ username: 1 }).limit(20).lean();
  res.json({ users });
});

usersRouter.get("/:id", async (req, res) => {
  const [user, postCount] = await Promise.all([
    User.findById(req.params.id).select("username createdAt").lean(), // never the email
    Post.countDocuments({ "author._id": req.params.id }),
  ]);
  if (!user) throw new HttpError(404, USER_GONE);
  res.json({ user: { _id: user._id, username: user.username, createdAt: user.createdAt, postCount } });
});

usersRouter.get("/:id/posts", optionalAuth, async (req, res) => {
  const { cursor } = req.query;
  const [exists, page] = await Promise.all([
    User.exists({ _id: req.params.id }),
    getUserPosts(req.params.id, cursor && readId(cursor)),
  ]);
  if (!exists) throw new HttpError(404, USER_GONE);
  res.json({ posts: page.posts.map((post) => toClientPost(post, req.me)), nextCursor: page.nextCursor });
});
