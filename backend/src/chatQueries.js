import mongoose from "mongoose";
import { HttpError } from "./errors.js";
import { User } from "./models.js";

// Each person has their own copy of a conversation, inside their own user document.
// Every change here updates both copies in one transaction: either both change or neither does.

export const MAX_MESSAGES = 100;

// If two transactions touch the same person at once, MongoDB stops one and this runs it again.
export async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

// My copy of my conversation with one person. Looking inside my own document is also the
// security check: there is no way to reach a conversation that I am not part of.
export async function findThread(myId, peerId, session = null) {
  const user = await User.findOne(
    { _id: myId, "threads.peer": peerId },
    { username: 1, threads: { $elemMatch: { peer: peerId } } }
  ).session(session).lean();
  return user?.threads?.[0] ?? null;
}

export async function findMessage(myId, peerId, messageId, session = null) {
  const thread = await findThread(myId, peerId, session);
  const message = thread?.messages.find(({ _id }) => String(_id) === messageId);
  return { thread, message };
}

async function changeBothCopies(myId, peerId, messageId, update, session) {
  for (const [owner, other] of [[myId, peerId], [peerId, myId]]) {
    await User.updateOne({ _id: owner, "threads.peer": other }, update, {
      session,
      arrayFilters: [{ "t.peer": other }, { "m._id": messageId }],
    });
  }
}

// My conversations, newest first, each with only its last message
export function getChatList(myId) {
  return User.aggregate([
    { $match: { _id: myId } },
    { $unwind: "$threads" },
    { $replaceRoot: { newRoot: "$threads" } },
    { $sort: { updatedAt: -1 } },
    {
      $project: {
        _id: 0,
        peer: { _id: "$peer", username: "$peerName" },
        unread: 1,
        updatedAt: 1,
        lastMessage: { $last: "$messages" },
      },
    },
  ]);
}

export const getPeerIds = async (myId) => (await User.distinct("threads.peer", { _id: myId })).map(String);

// Returns the time it was read, or null if there was nothing new to read.
export function markRead(myId, peerId) {
  return inTransaction(async (session) => {
    const thread = await findThread(myId, peerId, session);
    if (!thread?.unread) return null;
    const readAt = new Date();
    await User.updateOne({ _id: myId, "threads.peer": peerId }, { $set: { "threads.$.unread": 0 } }, { session });
    await User.updateOne({ _id: peerId, "threads.peer": myId }, { $set: { "threads.$.peerReadAt": readAt } }, { session });
    return readAt;
  });
}

export function setHeart(myId, peerId, messageId, hearted) {
  return inTransaction(async (session) => {
    const { message } = await findMessage(myId, peerId, messageId, session);
    if (!message || message.unsent) throw new HttpError(404, "This message no longer exists");
    const heartedBy = message.heartedBy.filter((userId) => String(userId) !== String(myId));
    if (hearted) heartedBy.push(myId);
    await changeBothCopies(myId, peerId, messageId, { $set: { "threads.$[t].messages.$[m].heartedBy": heartedBy } }, session);
    return { ...message, heartedBy };
  });
}

// Empties the message in both copies. Returns the old image address so the file can be deleted too.
export function unsendMessage(myId, peerId, messageId) {
  return inTransaction(async (session) => {
    const { thread, message } = await findMessage(myId, peerId, messageId, session);
    if (!message) throw new HttpError(404, "This message no longer exists");
    if (String(message.from) !== String(myId)) throw new HttpError(403, "You can only unsend your own messages");
    if (message.unsent) return { message, imageUrl: "" };

    const path = "threads.$[t].messages.$[m]";
    const emptied = { text: "", imageUrl: "", heartedBy: [], unsent: true };
    const fields = Object.fromEntries(Object.entries(emptied).map(([key, value]) => [`${path}.${key}`, value]));
    await changeBothCopies(myId, peerId, messageId, { $set: fields, $unset: { [`${path}.replyTo`]: 1 } }, session);

    for (const [owner, other] of [[myId, peerId], [peerId, myId]]) {
      // Replies keep a short quote of this message, so that has to go as well.
      await User.updateOne(
        { _id: owner, "threads.peer": other },
        { $set: { "threads.$[t].messages.$[r].replyTo.preview": "" } },
        { session, arrayFilters: [{ "t.peer": other }, { "r.replyTo._id": messageId }] }
      );
    }
    const wasUnread = !thread.peerReadAt || message.at > thread.peerReadAt;
    if (wasUnread) {
      await User.updateOne(
        { _id: peerId, threads: { $elemMatch: { peer: myId, unread: { $gt: 0 } } } },
        { $inc: { "threads.$.unread": -1 } },
        { session }
      );
    }
    const { replyTo, ...rest } = message;
    return { message: { ...rest, ...emptied }, imageUrl: message.imageUrl, wasUnread };
  });
}
