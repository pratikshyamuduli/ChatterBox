import { Router } from "express";
import { blockDemo, optionalAuth, requireAuth } from "../auth.js";
import { HttpError } from "../errors.js";
import { Post, User } from "../models.js";
import { avatarsOf, findAvatars, peopleIn, PUBLIC_FIELDS, toCard, toOwnProfile } from "../people.js";
import { getRecentAuthorIds, getUserPosts, toClientPost } from "../postQueries.js";
import { AVATAR_SIZE, deleteImage, deleteImageByUrl, readImage, uploadImage } from "../upload.js";
import { checkIdParam, readId, readLine, readText } from "../validate.js";

const USER_GONE = "This user does not exist";
const SUGGESTED = 8;

export const usersRouter = Router();
usersRouter.param("id", checkIdParam);

const sendPeople = (res, users) => res.json({ users: users.map(toCard), avatars: avatarsOf(users) });

// Find people to chat with: GET /api/users?search=may
usersRouter.get("/", requireAuth, async (req, res) => {
  const search = readText(req.query.search, { max: 20, label: "Search" }).toLowerCase();
  if (!search) return sendPeople(res, []);
  // Escape special characters, so the text is matched as it is and not run as a pattern.
  const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const users = await User.find({ username: pattern, _id: { $ne: req.me._id } })
    .select(PUBLIC_FIELDS).sort({ username: 1 }).limit(20).lean();
  sendPeople(res, users);
});

// "People to discover": whoever posted most recently, then the newest members if there is room.
usersRouter.get("/suggested", optionalAuth, async (req, res) => {
  const myId = String(req.me?._id ?? "");
  const wanted = (await getRecentAuthorIds()).filter((id) => id !== myId).slice(0, SUGGESTED);
  const found = await User.find({ _id: { $in: wanted } }).select(PUBLIC_FIELDS).lean();
  const people = wanted.map((id) => found.find((user) => String(user._id) === id)).filter(Boolean);

  if (people.length < SUGGESTED) {
    const skip = [...wanted, ...(myId ? [myId] : [])];
    const newest = await User.find({ _id: { $nin: skip } })
      .select(PUBLIC_FIELDS).sort({ _id: -1 }).limit(SUGGESTED - people.length).lean();
    people.push(...newest);
  }
  sendPeople(res, people);
});

usersRouter.get("/:id", async (req, res) => {
  const [user, postCount] = await Promise.all([
    User.findById(req.params.id).select(`${PUBLIC_FIELDS} bio createdAt`).lean(), // never the email
    Post.countDocuments({ "author._id": req.params.id }),
  ]);
  if (!user) throw new HttpError(404, USER_GONE);
  const { bio = "", createdAt } = user;
  res.json({ user: { ...toCard(user), bio, createdAt, postCount }, avatars: avatarsOf([user]) });
});

// Edit my profile. Only the fields that are sent change.
const FIELDS = {
  name: (value) => readLine(value, { max: 50, label: "Name" }),
  headline: (value) => readLine(value, { max: 80, label: "Headline" }),
  bio: (value) => readText(value, { max: 200, label: "Bio" }),
};

function checkOwner(req, res, next) {
  if (req.params.id.toLowerCase() !== String(req.me._id)) throw new HttpError(403, "You can only edit your own profile");
  next();
}

usersRouter.patch("/:id", requireAuth, checkOwner, blockDemo, readImage, async (req, res) => {
  const { removePhoto, ...body } = req.body ?? {};
  const changes = {};
  for (const [field, value] of Object.entries(body)) {
    if (!Object.hasOwn(FIELDS, field)) throw new HttpError(400, `"${field.slice(0, 30)}" can't be changed`);
    changes[field] = FIELDS[field](value);
  }

  const image = req.file && (await uploadImage(req.file.buffer, AVATAR_SIZE));
  if (image) changes.avatarUrl = image.url;
  else if (removePhoto === "true") changes.avatarUrl = "";

  let before;
  try {
    // "before" gives us the photo that this exact save replaced, even if two saves happen at once.
    before = await User.findByIdAndUpdate(req.me._id, { $set: changes }, { returnDocument: "before" })
      .select("avatarUrl").lean();
    if (!before) throw new HttpError(404, USER_GONE);
  } catch (err) {
    if (image) await deleteImage(image.publicId);
    throw err;
  }

  const user = toOwnProfile({ ...req.me, ...changes });
  res.json({ user, avatars: avatarsOf([user]) });
  // Only now is it safe to delete the old photo: the new one is saved.
  if ("avatarUrl" in changes && before.avatarUrl) await deleteImageByUrl(before.avatarUrl);
});

usersRouter.get("/:id/posts", optionalAuth, async (req, res) => {
  const { cursor } = req.query;
  const [exists, page] = await Promise.all([
    User.exists({ _id: req.params.id }),
    getUserPosts(req.params.id, cursor && readId(cursor)),
  ]);
  if (!exists) throw new HttpError(404, USER_GONE);
  res.json({
    posts: page.posts.map((post) => toClientPost(post, req.me)),
    nextCursor: page.nextCursor,
    avatars: await findAvatars(peopleIn(page.posts)),
  });
});
