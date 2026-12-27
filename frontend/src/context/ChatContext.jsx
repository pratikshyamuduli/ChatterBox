import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import { io } from "socket.io-client";
import { mergeAvatars } from "../api/avatars.js";
import { api, expireSession, getAuthToken, getErrorMessage, SERVER_URL } from "../api/client.js";
import { newMessageId, previewText } from "../utils/chat.js";
import { useAuth } from "./AuthContext.jsx";
import { chatReducer, INITIAL } from "./chatReducer.js";
import { useToast } from "./ToastContext.jsx";

const ChatContext = createContext(null);
export const useChat = () => useContext(ChatContext);

const TYPING_SHOWN_MS = 3500;
const TYPING_SENT_EVERY_MS = 2000;

export function ChatProvider({ children }) {
  const { user } = useAuth();
  const showToast = useToast();
  const [state, applyChange] = useReducer(chatReducer, INITIAL);
  const socketRef = useRef(null);
  // The page that is open right now. After a reconnect we load it again to get what was missed.
  const openChat = useRef(null);
  const myId = user?._id;
  const activeId = useRef(null);

  // Everything the chat screens can do. It only changes when another person logs in.
  const actions = useMemo(() => {
    const queues = {}; // one waiting line per person, so messages arrive in the order they were written
    const busyHearts = new Set();
    let lastTyping = 0;

    // Slow answers can arrive after someone logs out. They must not end up in the next person's chats.
    const isActive = () => activeId.current === myId;
    const dispatch = (action) => isActive() && applyChange(action);

    async function loadList() {
      dispatch({ type: "listLoading" });
      try {
        const { data } = await api.get("/chat");
        dispatch({ type: "listLoaded", threads: data.threads });
      } catch (error) {
        dispatch({ type: "listFailed", error: getErrorMessage(error) });
      }
    }

    async function loadChat(id) {
      dispatch({ type: "chatLoading", id });
      try {
        const { data } = await api.get(`/chat/${id}`);
        dispatch({ type: "chatLoaded", id, data });
      } catch (error) {
        dispatch({ type: "chatFailed", id, error: getErrorMessage(error) });
      }
    }

    async function deliver(peer, draft) {
      if (!isActive()) return; // never send it from another account
      const id = peer._id;
      const change = (values) => dispatch({ type: "draftChanged", id, messageId: draft._id, change: values });
      const form = new FormData();
      form.append("id", draft._id);
      form.append("text", draft.text);
      if (draft.replyTo) form.append("replyTo", draft.replyTo._id);
      if (draft.file) form.append("image", draft.file);
      try {
        const { data } = await api.post(`/chat/${id}`, form, {
          timeout: draft.file ? 180_000 : 90_000,
          onUploadProgress: (sent) => draft.file && change({ progress: Math.round((sent.progress ?? 0) * 100) }),
        });
        dispatch({ type: "saved", id, peer, message: data.message, isMine: true });
      } catch (error) {
        change({ status: "failed" });
        // "No connection" is clear from the message itself. Other reasons need explaining.
        if (error.response) showToast(getErrorMessage(error));
      }
    }

    function addToQueue(peer, draft) {
      queues[peer._id] = (queues[peer._id] ?? Promise.resolve()).then(() => deliver(peer, draft));
    }

    function send(peer, { text, file, replyTo }) {
      const draft = {
        _id: newMessageId(),
        from: myId,
        text,
        imageUrl: "",
        localUrl: file && URL.createObjectURL(file),
        file,
        replyTo: replyTo && { _id: replyTo._id, preview: previewText(replyTo) },
        heartedBy: [],
        at: new Date().toISOString(),
        status: "sending",
        progress: 0,
      };
      dispatch({ type: "draft", id: peer._id, message: draft });
      addToQueue(peer, draft);
    }

    function retry(peer, draft) {
      if (draft.status !== "failed") return;
      dispatch({ type: "draftChanged", id: peer._id, messageId: draft._id, change: { status: "sending", progress: 0 } });
      addToQueue(peer, draft); // the same id as before, so the server can spot a repeat
    }

    async function toggleHeart(id, message) {
      if (message.status || message.unsent || busyHearts.has(message._id)) return;
      busyHearts.add(message._id);
      const isHearted = message.heartedBy.includes(myId);
      const others = message.heartedBy.filter((userId) => userId !== myId);
      const show = (heartedBy) => dispatch({ type: "changed", id, message: { _id: message._id, heartedBy } });
      show(isHearted ? others : [...others, myId]);
      try {
        const { data } = await api[isHearted ? "delete" : "put"](`/chat/${id}/messages/${message._id}/heart`);
        dispatch({ type: "changed", id, message: data.message });
      } catch (error) {
        show(message.heartedBy);
        showToast(getErrorMessage(error));
      } finally {
        busyHearts.delete(message._id);
      }
    }

    // Not instant on purpose: it must not look deleted while the other person can still see it.
    async function unsend(id, message) {
      try {
        const { data } = await api.delete(`/chat/${id}/messages/${message._id}`);
        dispatch({ type: "changed", id, message: data.message });
      } catch (error) {
        showToast(getErrorMessage(error));
      }
    }

    function markRead(id) {
      dispatch({ type: "read", id });
      api.post(`/chat/${id}/read`).catch(() => {}); // the next visit tries again
    }

    function tellTyping(id) {
      if (Date.now() - lastTyping < TYPING_SENT_EVERY_MS) return;
      lastTyping = Date.now();
      socketRef.current?.volatile.emit("typing", id); // volatile: dropped when offline, not sent late
    }

    function setOpenChat(id) {
      openChat.current = id;
    }

    return { dispatch, loadList, loadChat, send, retry, toggleHeart, unsend, markRead, tellTyping, setOpenChat };
  }, [myId, showToast]);

  useEffect(() => {
    activeId.current = myId;
    applyChange({ type: "reset" });
    if (!myId) return;
    const { dispatch } = actions;
    actions.loadList();

    const typingTimers = {};
    let retryTimer;
    // A function, so every reconnect uses the current token.
    const socket = io(SERVER_URL, { auth: (send) => send({ token: getAuthToken() }), reconnectionDelayMax: 5000 });
    socketRef.current = socket;

    // Runs on the first connection and after every reconnection, so nothing sent in between is missed.
    socket.on("connect", () => {
      actions.loadList();
      if (openChat.current) actions.loadChat(openChat.current);
    });
    socket.on("connect_error", (error) => {
      if (error.message === "unauthorized") expireSession();
      // Socket.IO retries lost connections by itself, but not when the server refused it.
      else if (!socket.active) retryTimer = setTimeout(() => socket.connect(), 3000);
    });

    socket.on("message", ({ peer, message }) => {
      mergeAvatars({ [peer._id]: peer.avatarUrl ?? "" });
      dispatch({ type: "saved", id: peer._id, peer, message, isMine: message.from === myId });
    });
    socket.on("messageChanged", ({ peer, message, wasUnread }) =>
      dispatch({ type: "changed", id: peer._id, message, wasUnread })
    );
    socket.on("seen", ({ peerId, peerReadAt }) => dispatch({ type: "seen", id: peerId, peerReadAt }));
    socket.on("read", ({ peerId }) => dispatch({ type: "read", id: peerId }));
    socket.on("presence", ({ userId, online }) => dispatch({ type: "presence", id: userId, online }));
    socket.on("typing", ({ userId }) => {
      dispatch({ type: "typing", id: userId, isTyping: true });
      clearTimeout(typingTimers[userId]);
      typingTimers[userId] = setTimeout(() => dispatch({ type: "typing", id: userId, isTyping: false }), TYPING_SHOWN_MS);
    });

    return () => {
      activeId.current = null;
      socket.disconnect();
      clearTimeout(retryTimer);
      Object.values(typingTimers).forEach(clearTimeout);
    };
  }, [myId, actions]);

  const value = useMemo(() => {
    const threads = Object.values(state.threads).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    const unreadTotal = threads.reduce((total, thread) => total + thread.unread, 0);
    return { ...state, ...actions, threadList: threads, unreadTotal };
  }, [state, actions]);

  return <ChatContext value={value}>{children}</ChatContext>;
}
