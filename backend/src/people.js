import { User } from "./models.js";

// Posts, likes, comments and chats store a person's id and username, but not their photo, because
// photos change. Each response adds `avatars`: { userId: photo address }, found with one query.

export const avatarsOf = (users) => Object.fromEntries(users.map((user) => [user._id, user.avatarUrl ?? ""]));

export async function findAvatars(ids) {
  const unique = [...new Set(ids.map(String))];
  if (unique.length === 0) return {};
  return avatarsOf(await User.find({ _id: { $in: unique } }).select("avatarUrl").lean());
}

// Everyone visible on a page of posts: the authors and the people who liked them
export const peopleIn = (posts) => posts.flatMap((post) => [post.author._id, ...post.likes.map((like) => like.user)]);

// What anyone may see about a person. Never add the email here.
export const PUBLIC_FIELDS = "username name headline avatarUrl";
export const toCard = ({ _id, username, name = "", headline = "", avatarUrl = "" }) => ({ _id, username, name, headline, avatarUrl });

// What a person may see about themselves. The Google id itself stays on the server.
export const toOwnProfile = ({ _id, username, email, createdAt, name = "", headline = "", bio = "", avatarUrl = "", googleId }) => ({
  _id, username, email, createdAt, name, headline, bio, avatarUrl, hasGoogle: Boolean(googleId),
});
