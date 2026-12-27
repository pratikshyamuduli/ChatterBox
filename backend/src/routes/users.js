import { Router } from "express";
import { optionalAuth } from "../auth.js";
import { HttpError } from "../errors.js";
import { Post, User } from "../models.js";
import { getUserPosts, toClientPost } from "../postQueries.js";
import { checkIdParam, readId } from "../validate.js";

const USER_GONE = "This user does not exist";

export const usersRouter = Router();
usersRouter.param("id", checkIdParam);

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
