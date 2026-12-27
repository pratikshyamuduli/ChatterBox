import { Server } from "socket.io";
import { findUserByToken } from "./auth.js";
import { getPeerIds } from "./chatQueries.js";
import { CLIENT_URLS } from "./config.js";

// Live updates. Messages are always saved through the normal API first;
// this file only tells people's open apps that something changed.

let io = null;
const peersOf = new Map(); // online user id -> Set of the people they have a conversation with
const TYPING_GAP_MS = 1000;

const roomOf = (userId) => `user:${userId}`;

// Everyone has one private room. All their open tabs and devices are in it.
export function sendTo(userId, event, data) {
  io?.to(roomOf(userId)).emit(event, data);
}

export const isOnline = (userId) => Boolean(io?.sockets.adapter.rooms.has(roomOf(userId)));

// Called after every message. For a new conversation it introduces the two people to each other,
// so typing and the online dot work at once, without reconnecting.
export function rememberPeers(a, b) {
  for (const [userId, peerId] of [[String(a), String(b)], [String(b), String(a)]]) {
    const peers = peersOf.get(userId);
    if (!peers || peers.has(peerId)) continue;
    peers.add(peerId);
    sendTo(userId, "presence", { userId: peerId, online: isOnline(peerId) });
  }
}

function announce(userId, online) {
  for (const peerId of peersOf.get(userId) ?? []) sendTo(peerId, "presence", { userId, online });
}

async function handleConnection(socket) {
  const { userId } = socket.data;
  const wasOnline = isOnline(userId);
  socket.join(roomOf(userId));

  let lastTyping = 0;
  socket.on("typing", (peerId) => {
    // Only people who already talk to each other, and not too often.
    if (typeof peerId !== "string" || !peersOf.get(userId)?.has(peerId)) return;
    if (Date.now() - lastTyping < TYPING_GAP_MS) return;
    lastTyping = Date.now();
    sendTo(peerId, "typing", { userId });
  });

  socket.on("disconnect", () => {
    if (isOnline(userId)) return; // another tab is still open
    announce(userId, false);
    peersOf.delete(userId);
  });

  try {
    const peerIds = await getPeerIds(socket.data.me._id);
    if (!isOnline(userId)) return; // left while we were loading
    peersOf.set(userId, new Set([...(peersOf.get(userId) ?? []), ...peerIds]));
    if (!wasOnline) announce(userId, true);
  } catch (err) {
    console.error("Could not load chat partners:", err.name);
  }
}

export function startRealtime(server) {
  io = new Server(server, {
    cors: { origin: CLIENT_URLS },
    // Browsers don't apply CORS to WebSockets, so check the website's address here too.
    allowRequest: (req, done) => {
      const { origin } = req.headers;
      done(null, !origin || CLIENT_URLS.includes(origin));
    },
    maxHttpBufferSize: 10_000, // clients only ever send tiny "typing" events
  });

  // The same check as requireAuth: no valid token, no connection.
  io.use(async (socket, next) => {
    try {
      const me = await findUserByToken(socket.handshake.auth?.token);
      if (!me) return next(new Error("unauthorized"));
      socket.data.me = me;
      socket.data.userId = String(me._id);
      next();
    } catch {
      next(new Error("unavailable"));
    }
  });
  io.on("connection", handleConnection);
}
