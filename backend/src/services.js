// services.js
import { User, Post } from "./models.js";

// Feed: newest first, cursor = _id of the last post the client already has
export async function getFeed(cursor, limit = 10) {
  const rows = await Post.find(cursor ? { _id: { $lt: cursor } } : {})
    .sort({ _id: -1 }).limit(limit + 1).select("-comments").lean();
  const hasMore = rows.length > limit;
  const posts = rows.slice(0, limit);
  return { posts, nextCursor: hasMore ? posts.at(-1)._id : null };
}

// Like: the filter makes it safe against double taps
export async function setLike(postId, me, liked) {
  const [filter, update] = liked
    ? [{ _id: postId, "likes.user": { $ne: me._id } },
       { $push: { likes: { user: me._id, username: me.username } }, $inc: { likeCount: 1 } }]
    : [{ _id: postId, "likes.user": me._id },
       { $pull: { likes: { user: me._id } }, $inc: { likeCount: -1 } }];
  await Post.updateOne(filter, update);
  return Post.findById(postId).select("likes likeCount").lean();
}

// Chat: each user document holds its own copy, capped at the last 100 messages
export async function saveMessage(me, peer, text) {
  const msg = { from: me._id, text, at: new Date() };
  const copy = (owner, other, unread) => [
    { updateOne: { filter: { _id: owner._id, "threads.peer": { $ne: other._id } },
      update: { $push: { threads: { peer: other._id, peerName: other.username, unread: 0, messages: [] } } } } },
    { updateOne: { filter: { _id: owner._id, threads: { $elemMatch: { peer: other._id } } },
      update: { $push: { "threads.$.messages": { $each: [msg], $slice: -100 } },
                $set: { "threads.$.updatedAt": msg.at }, $inc: { "threads.$.unread": unread } } } },
  ];
  await User.bulkWrite([...copy(me, peer, 0), ...copy(peer, me, 1)]);
  return msg;
}
