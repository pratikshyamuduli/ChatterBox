import mongoose from "mongoose";
import { Post } from "./models.js";

// The most liked or most commented posts. _id breaks ties, so newer posts come first.
export function getTopPosts(countField, limit = 30) {
  return Post.find().sort({ [countField]: -1, _id: -1 }).limit(limit).select("-comments").lean();
}

// The people who posted most recently, without repeats. Only the last 200 posts are checked,
// so this stays fast however many posts there are.
export async function getRecentAuthorIds() {
  const posts = await Post.find().sort({ _id: -1 }).limit(200).select("author._id").lean();
  return [...new Set(posts.map((post) => String(post.author._id)))];
}

// One person's posts, paged the same way as getFeed
export async function getUserPosts(userId, cursor, limit = 10) {
  const filter = { "author._id": userId };
  if (cursor) filter._id = { $lt: cursor };
  const rows = await Post.find(filter).sort({ _id: -1 }).limit(limit + 1).select("-comments").lean();
  const posts = rows.slice(0, limit);
  return { posts, nextCursor: rows.length > limit ? posts.at(-1)._id : null };
}

// The comment and the new count are saved in one update, so they can never disagree.
export async function addComment(postId, me, text) {
  const comment = {
    _id: new mongoose.Types.ObjectId(),
    user: me._id,
    username: me.username,
    text,
    createdAt: new Date(),
  };
  const post = await Post.findOneAndUpdate(
    { _id: postId },
    { $push: { comments: comment }, $inc: { commentCount: 1 } },
    { returnDocument: "after" }
  ).select("commentCount").lean();
  return post && { comment, commentCount: post.commentCount };
}

// Chooses exactly what the client sees. "liked" is only added for logged-in users.
export function toClientPost(post, me) {
  const { _id, author, text, imageUrl, likes, likeCount, commentCount, createdAt } = post;
  const result = { _id, author, text, imageUrl, likes, likeCount, commentCount, createdAt };
  if (me) result.liked = likes.some((like) => String(like.user) === String(me._id));
  return result;
}
