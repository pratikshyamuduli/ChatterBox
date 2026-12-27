// All chat data in one place. This function only calculates the next state from the last one,
// so it has no network code and is easy to follow.
//
// threads: { [personId]: { peer, unread, updatedAt, lastMessage } }   the chat list
// chats:   { [personId]: { status, error, peer, messages, peerReadAt } }   opened conversations
//
// A message that is not saved yet has `status`: "sending" or "failed". Saved ones have none.

export const EMPTY_CHAT = { status: "loading", error: "", peer: null, messages: [], peerReadAt: null };
export const INITIAL = { listStatus: "loading", listError: "", threads: {}, chats: {}, online: {}, typing: {} };

// Saved messages by time, and waiting ones at the end.
function sortMessages(messages) {
  return messages.toSorted((a, b) => Boolean(a.status) - Boolean(b.status) || new Date(a.at) - new Date(b.at));
}

// Adds a message, or replaces the one with the same id. localUrl is the picture on this device:
// keeping it avoids a flicker when the uploaded version is ready.
function upsert(messages, message) {
  const old = messages.find(({ _id }) => _id === message._id);
  const next = old?.localUrl && !message.unsent ? { ...message, localUrl: old.localUrl } : message;
  return sortMessages(old ? messages.map((m) => (m === old ? next : m)) : [...messages, next]);
}

const changeChat = (state, id, change) => {
  const chat = state.chats[id];
  return chat ? { ...state, chats: { ...state.chats, [id]: { ...chat, ...change(chat) } } } : state;
};
const changeThread = (state, id, change) => {
  const thread = state.threads[id];
  return thread ? { ...state, threads: { ...state.threads, [id]: { ...thread, ...change(thread) } } } : state;
};

export function chatReducer(state, action) {
  const { id } = action; // the other person
  switch (action.type) {
    case "reset":
      return INITIAL;

    case "listLoading":
      return state.listStatus === "ready" ? state : { ...state, listStatus: "loading" };
    case "listFailed":
      return state.listStatus === "ready" ? state : { ...state, listStatus: "error", listError: action.error };
    case "listLoaded": {
      const threads = {};
      const online = { ...state.online };
      for (const { online: isOnline, ...thread } of action.threads) {
        threads[thread.peer._id] = thread;
        online[thread.peer._id] = isOnline;
      }
      return { ...state, listStatus: "ready", threads, online };
    }

    case "chatLoading":
      return state.chats[id]?.status === "ready" ? state : { ...state, chats: { ...state.chats, [id]: { ...EMPTY_CHAT, ...state.chats[id], status: "loading" } } };
    case "chatFailed":
      return changeChat(state, id, (chat) => (chat.status === "ready" ? {} : { status: "error", error: action.error }));
    case "chatLoaded": {
      const { peer, messages, peerReadAt, unread, online } = action.data;
      const known = state.chats[id]?.messages ?? [];
      const lastAt = new Date(messages.at(-1)?.at ?? 0);
      // Keep what the server's answer can't contain: unsent drafts, and anything that arrived meanwhile.
      const extra = known.filter((m) => !messages.some(({ _id }) => _id === m._id) && (m.status || new Date(m.at) > lastAt));
      const merged = messages.reduce((list, m) => {
        const localUrl = !m.unsent && known.find(({ _id }) => _id === m._id)?.localUrl;
        return [...list, localUrl ? { ...m, localUrl } : m];
      }, []);
      const next = {
        ...state,
        online: { ...state.online, [id]: online },
        chats: { ...state.chats, [id]: { status: "ready", error: "", peer, messages: sortMessages([...merged, ...extra]), peerReadAt } },
      };
      return changeThread(next, id, () => ({ unread }));
    }

    // My own message, before the server knows about it, and its progress
    case "draft":
      return changeChat(state, id, (chat) => ({ messages: upsert(chat.messages, action.message) }));
    case "draftChanged":
      return changeChat(state, id, (chat) => ({
        // Only while it is still waiting: a late error must not mark a saved message as failed.
        messages: chat.messages.map((m) => (m._id === action.messageId && m.status ? { ...m, ...action.change } : m)),
      }));

    // A message was saved: mine or theirs
    case "saved": {
      const { message, peer, isMine } = action;
      const thread = state.threads[id];
      const chat = state.chats[id];
      const next = changeChat(state, id, () => ({ messages: upsert(chat.messages, message) }));

      // The same message can arrive twice: as an answer and as a live update. Count it only once.
      const isLatest = !thread || new Date(message.at) > new Date(thread.updatedAt);
      const isKnown = chat?.status === "ready" ? chat.messages.some((m) => m._id === message._id && !m.status) : !isLatest;
      if (isKnown) return next;
      return {
        ...next,
        typing: isMine ? next.typing : { ...next.typing, [id]: false },
        threads: {
          ...next.threads,
          [id]: {
            peer,
            lastMessage: isLatest ? message : thread.lastMessage,
            updatedAt: isLatest ? message.at : thread.updatedAt,
            unread: (thread?.unread ?? 0) + (isMine ? 0 : 1),
          },
        },
      };
    }

    // A heart or an unsend
    case "changed": {
      const { message, wasUnread } = action;
      const next = changeChat(state, id, (chat) => ({
        messages: chat.messages.map((m) => {
          if (m._id === message._id) return message.unsent ? message : { ...m, ...message };
          if (message.unsent && m.replyTo?._id === message._id) return { ...m, replyTo: { ...m.replyTo, preview: "" } };
          return m;
        }),
      }));
      return changeThread(next, id, (thread) => ({
        lastMessage: thread.lastMessage?._id === message._id ? message : thread.lastMessage,
        unread: wasUnread ? Math.max(0, thread.unread - 1) : thread.unread,
      }));
    }

    case "read": // I read their messages
      return changeThread(state, id, () => ({ unread: 0 }));
    case "seen": // they read mine
      return changeChat(state, id, () => ({ peerReadAt: action.peerReadAt }));
    case "presence":
      return { ...state, online: { ...state.online, [id]: action.online } };
    case "typing":
      return { ...state, typing: { ...state.typing, [id]: action.isTyping } };
    default:
      return state;
  }
}
