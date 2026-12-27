import { Router } from "express";
import { optionalAuth, requireAuth } from "../auth.js";
import { HttpError } from "../errors.js";
import { Post } from "../models.js";
import { addComment, getTopPosts, toClientPost } from "../postQueries.js";
import { findAvatars, peopleIn } from "../people.js";
import { getFeed, setLike } from "../services.js";
import { deleteImage, readImage, uploadImage } from "../upload.js";
import { checkIdParam, readId, readText } from "../validate.js";

const TOP_SORTS = { liked: "likeCount", commented: "commentCount" };
const POST_GONE = "This post no longer exists";

export const postsRouter = Router();
postsRouter.param("id", checkIdParam);

postsRouter.get("/", optionalAuth, async (req, res) => {
  const { sort = "latest", cursor } = req.query;
  let page;
  if (sort === "latest") page = await getFeed(cursor && readId(cursor));
  else if (sort === "liked" || sort === "commented") {
    page = { posts: await getTopPosts(TOP_SORTS[sort]), nextCursor: null };
  } else throw new HttpError(400, "Sort must be latest, liked or commented");

  res.json({
    posts: page.posts.map((post) => toClientPost(post, req.me)),
    nextCursor: page.nextCursor,
    avatars: await findAvatars(peopleIn(page.posts)),
  });
});

// requireAuth comes before readImage, so guests can't make the server read big files.
postsRouter.post("/", requireAuth, readImage, async (req, res) => {
  const text = readText(req.body?.text, { max: 1000, label: "Post text" });
  if (!text && !req.file) throw new HttpError(400, "Add some text or an image");

  const image = req.file && (await uploadImage(req.file.buffer));
  try {
    const { _id, username } = req.me;
    const post = await Post.create({ author: { _id, username }, text, imageUrl: image?.url });
    res.status(201).json({ post: toClientPost(post.toObject(), req.me) });
  } catch (err) {
    if (image) await deleteImage(image.publicId); // don't leave an image that no post uses
    throw err;
  }
});

const likeHandler = (liked) => async (req, res) => {
  const post = await setLike(req.params.id, req.me, liked);
  if (!post) throw new HttpError(404, POST_GONE);
  const avatars = await findAvatars(post.likes.map((like) => like.user));
  res.json({ liked, likeCount: post.likeCount, likes: post.likes, avatars });
};
postsRouter.put("/:id/like", requireAuth, likeHandler(true));
postsRouter.delete("/:id/like", requireAuth, likeHandler(false));

postsRouter.get("/:id/comments", async (req, res) => {
  const post = await Post.findById(req.params.id).select("comments commentCount").lean();
  if (!post) throw new HttpError(404, POST_GONE);
  const avatars = await findAvatars(post.comments.map((comment) => comment.user));
  res.json({ comments: post.comments, commentCount: post.commentCount, avatars });
});

postsRouter.post("/:id/comments", requireAuth, async (req, res) => {
  const text = readText(req.body?.text, { max: 500, label: "Comment", required: true });
  const result = await addComment(req.params.id, req.me, text);
  if (!result) throw new HttpError(404, POST_GONE);
  res.status(201).json(result);
});
