import { Router } from "express";
import { requireAuth } from "../auth.js";
import { findMessage, findThread, getChatList, markRead, setHeart, unsendMessage } from "../chatQueries.js";
import { HttpError } from "../errors.js";
import { User } from "../models.js";
import { avatarsOf, findAvatars } from "../people.js";
import { rateLimit } from "../rateLimit.js";
import { isOnline, rememberPeers, sendTo } from "../realtime.js";
import { saveMessage } from "../services.js";
import { deleteImage, deleteImageByUrl, readImage, uploadImage } from "../upload.js";
import { checkIdParam, readId, readText } from "../validate.js";

export const chatRouter = Router();
chatRouter.use(requireAuth);
chatRouter.param("messageId", checkIdParam);

// Every route with :userId is about "me and that person".
chatRouter.param("userId", async (req, res, next, userId) => {
  readId(userId);
  if (userId.toLowerCase() === String(req.me._id)) throw new HttpError(400, "You can't message yourself");
  req.peer = await User.findById(userId).select("username avatarUrl").lean();
  if (!req.peer) throw new HttpError(404, "This user does not exist");
  next();
});

const sendLimit = rateLimit({
  max: 60,
  windowMs: 60_000,
  countAll: true,
  keyOf: (req) => String(req.me._id), // per person, not per address
  message: "You're sending messages too fast. Please wait a moment.",
});

const toPeer = ({ _id, username, avatarUrl }) => ({ _id, username, avatarUrl });

// Each side gets the same message, labelled with the person on the other end.
function tellBoth(event, me, peer, message) {
  sendTo(peer._id, event, { peer: toPeer(me), message });
  sendTo(me._id, event, { peer: toPeer(peer), message });
}

chatRouter.get("/", async (req, res) => {
  const threads = await getChatList(req.me._id);
  res.json({
    threads: threads.map((thread) => ({ ...thread, online: isOnline(thread.peer._id) })),
    avatars: await findAvatars(threads.map((thread) => thread.peer._id)),
  });
});

chatRouter.get("/:userId", async (req, res) => {
  const thread = await findThread(req.me._id, req.peer._id);
  res.json({
    peer: req.peer,
    online: isOnline(req.peer._id),
    messages: thread?.messages ?? [],
    unread: thread?.unread ?? 0,
    peerReadAt: thread?.peerReadAt ?? null,
    avatars: avatarsOf([req.peer]),
  });
});

chatRouter.post("/:userId", sendLimit, readImage, async (req, res) => {
  const { me, peer } = req;
  const id = readId(req.body?.id).toLowerCase();
  const text = readText(req.body?.text, { max: 1000, label: "Message" });
  const replyToId = req.body?.replyTo ? readId(req.body.replyTo).toLowerCase() : null;
  if (!text && !req.file) throw new HttpError(400, "Write a message or add an image");

  // A retry of something that did arrive: answer now instead of uploading the image again.
  const { message: earlier } = await findMessage(me._id, peer._id, id);
  if (earlier) return res.json({ message: earlier });

  const image = req.file && (await uploadImage(req.file.buffer));
  let saved;
  try {
    saved = await saveMessage(me, peer, { id, text, imageUrl: image?.url ?? "", replyToId });
  } catch (err) {
    if (image) await deleteImage(image.publicId);
    throw err;
  }
  if (saved.isNew) {
    rememberPeers(me._id, peer._id);
    tellBoth("message", me, peer, saved.message);
  } else if (image) await deleteImage(image.publicId); // the same message was saved by a parallel retry
  res.status(saved.isNew ? 201 : 200).json({ message: saved.message });
  if (saved.unusedImageUrl) await deleteImageByUrl(saved.unusedImageUrl);
});

chatRouter.post("/:userId/read", async (req, res) => {
  const { me, peer } = req;
  const readAt = await markRead(me._id, peer._id);
  if (readAt) {
    sendTo(peer._id, "seen", { peerId: me._id, peerReadAt: readAt });
    sendTo(me._id, "read", { peerId: peer._id }); // clears the badge in my other tabs
  }
  res.json({ unread: 0 });
});

const heartHandler = (hearted) => async (req, res) => {
  const { me, peer } = req;
  const message = await setHeart(me._id, peer._id, req.params.messageId, hearted);
  tellBoth("messageChanged", me, peer, message);
  res.json({ message });
};
chatRouter.put("/:userId/messages/:messageId/heart", heartHandler(true));
chatRouter.delete("/:userId/messages/:messageId/heart", heartHandler(false));

chatRouter.delete("/:userId/messages/:messageId", async (req, res) => {
  const { me, peer } = req;
  const { message, imageUrl, wasUnread } = await unsendMessage(me._id, peer._id, req.params.messageId);
  // wasUnread lets the other person's badge go down by one
  sendTo(peer._id, "messageChanged", { peer: toPeer(me), message, wasUnread });
  sendTo(me._id, "messageChanged", { peer, message });
  res.json({ message });
  if (imageUrl) await deleteImageByUrl(imageUrl);
});
