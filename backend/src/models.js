// models.js
import mongoose from "mongoose";
const { Schema, model } = mongoose;
const id = Schema.Types.ObjectId;

const message = new Schema({ from: id, text: String, at: Date }, { _id: false });
const thread = new Schema(
  { peer: id, peerName: String, unread: { type: Number, default: 0 }, updatedAt: Date, messages: [message] },
  { _id: false }
);
const userSchema = new Schema({
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  threads: { type: [thread], select: false }, // chat lives here, so no third collection
}, { timestamps: true });

const postSchema = new Schema({
  author: { _id: id, username: String },
  text: { type: String, trim: true, maxlength: 1000, default: "" },
  imageUrl: { type: String, default: "" },
  likes: [{ _id: false, user: id, username: String }],
  comments: [{ user: id, username: String, text: { type: String, maxlength: 500 }, createdAt: Date }],
  likeCount: { type: Number, default: 0 },
  commentCount: { type: Number, default: 0 },
}, { timestamps: true });
postSchema.pre("validate", function () {
  if (!this.text && !this.imageUrl) this.invalidate("text", "Add some text or an image");
});

export const User = model("User", userSchema);
export const Post = model("Post", postSchema);
