// Fills the database with a demo account and sample posts. Run it with: npm run seed
// Safe to run again: it only adds what is missing and never changes or deletes anything.
import crypto from "node:crypto";
import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb, isDbConnected } from "../src/db.js";
import { Post, User } from "../src/models.js";
import { deleteImage, uploadImage } from "../src/upload.js";
import { DEMO, POSTS, SAMPLE_USERNAMES } from "./data.js";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

async function findOrCreateUser({ username, email, password }) {
  const existing = await User.findOne({ email }).select("username").lean();
  if (existing) return existing;
  console.log(`Adding user ${username}`);
  return User.create({ username, email, passwordHash: await bcrypt.hash(password, 10) });
}

async function addPostIfMissing(sample, users) {
  const author = users.get(sample.author);
  if (await Post.exists({ "author._id": author._id, text: sample.text })) return;

  const postedAt = Date.now() - sample.hoursAgo * HOUR;
  const person = (username) => ({ user: users.get(username)._id, username });
  const image = sample.image && (await uploadImage(await readFile(new URL(`./images/${sample.image}.png`, import.meta.url))));
  try {
    await Post.create({
      // An id starts with its creation time, and the feed sorts by id, so old posts need old ids.
      _id: mongoose.Types.ObjectId.createFromHexString(
        Math.floor(postedAt / 1000).toString(16) + crypto.randomBytes(8).toString("hex")
      ),
      author: { _id: author._id, username: sample.author },
      text: sample.text,
      imageUrl: image?.url,
      createdAt: new Date(postedAt),
      likes: sample.likes.map(person),
      likeCount: sample.likes.length,
      comments: sample.comments.map(([username, text], index) => ({
        ...person(username),
        text,
        createdAt: new Date(postedAt + (index + 1) * 20 * MINUTE),
      })),
      commentCount: sample.comments.length,
    });
    console.log(`Added post: ${sample.text.slice(0, 40)}`);
  } catch (error) {
    if (image) await deleteImage(image.publicId);
    throw error;
  }
}

await connectDb();
if (!isDbConnected()) process.exit(1);

try {
  const people = [
    DEMO,
    // Nobody needs to log in as these users, so each gets a random password that is never saved.
    ...SAMPLE_USERNAMES.map((username) => ({
      username,
      email: `${username}@example.com`,
      password: crypto.randomBytes(24).toString("base64url"),
    })),
  ];
  const users = new Map();
  for (const person of people) users.set(person.username, await findOrCreateUser(person));
  for (const sample of POSTS) await addPostIfMissing(sample, users);
  console.log("Seed finished");
} catch (error) {
  console.error("Seed failed:", error.name, error.code ?? "");
  process.exitCode = 1;
}
await mongoose.disconnect();
