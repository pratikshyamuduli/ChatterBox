// models.js
import mongoose from "mongoose";
const { Schema, model } = mongoose;
const id = Schema.Types.ObjectId;

const reply = new Schema({ _id: id, preview: String }, { _id: false });
const message = new Schema({
  _id: id, // the same in both people's copies
  from: id,
  text: { type: String, maxlength: 1000, default: "" },
  imageUrl: { type: String, default: "" },
  replyTo: { type: reply, default: undefined },
  heartedBy: [id],
  unsent: { type: Boolean, default: false },
  at: Date,
}, { _id: false });
const thread = new Schema(
  { peer: id, peerName: String, unread: { type: Number, default: 0 }, updatedAt: Date, messages: [message],
    peerReadAt: Date }, // when the other person last read this conversation
  { _id: false }
);
const userSchema = new Schema({
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, select: false }, // empty for people who signed up with Google
  googleId: { type: String, select: false },
  // Optional profile details. Accounts made before these existed simply don't have them.
  name: { type: String, trim: true, maxlength: 50 },
  headline: { type: String, trim: true, maxlength: 80 },
  bio: { type: String, trim: true, maxlength: 200 },
  avatarUrl: String,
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

// Indexes: one for each way we list posts. "Latest" uses the built-in _id index,
// and "unique" above already gives username and email their own.
postSchema.index({ likeCount: -1, _id: -1 });
postSchema.index({ commentCount: -1, _id: -1 });
postSchema.index({ "author._id": 1, _id: -1 });

// One Google account can belong to one person only. "partial" skips everyone without Google.
userSchema.index({ googleId: 1 }, { unique: true, partialFilterExpression: { googleId: { $type: "string" } } });

export const User = model("User", userSchema);
export const Post = model("Post", postSchema);
