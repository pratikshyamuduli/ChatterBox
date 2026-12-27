import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, IconButton, Link, Skeleton, Stack, Typography } from "@mui/material";
import BackIcon from "@mui/icons-material/ArrowBackRounded";
import DownIcon from "@mui/icons-material/ArrowDownwardRounded";
import { Link as RouterLink } from "react-router-dom";
import ImageViewer from "../components/chat/ImageViewer.jsx";
import MessageBubble from "../components/chat/MessageBubble.jsx";
import MessageInput from "../components/chat/MessageInput.jsx";
import MessageMenu from "../components/chat/MessageMenu.jsx";
import TypingDots from "../components/chat/TypingDots.jsx";
import Message from "../components/Message.jsx";
import UserAvatar from "../components/UserAvatar.jsx";
import WakingNotice from "../components/WakingNotice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useChat } from "../context/ChatContext.jsx";
import { EMPTY_CHAT } from "../context/chatReducer.js";
import { useToast } from "../context/ToastContext.jsx";
import { usePageVisible } from "../hooks/usePageVisible.js";
import { useStickToBottom } from "../hooks/useStickToBottom.js";
import { layoutMessages } from "../utils/chat.js";

function Header({ peer, isOnline }) {
  return (
    <Stack
      component="header"
      direction="row"
      spacing={1}
      sx={{ flexShrink: 0, alignItems: "center", minHeight: 56, px: 1.5, pt: "env(safe-area-inset-top)", borderBottom: 1, borderColor: "divider" }}
    >
      <IconButton component={RouterLink} to="/chat" color="inherit" aria-label="Back to chats"><BackIcon /></IconButton>
      {peer ? (
        <Link component={RouterLink} to={`/u/${peer._id}`} color="inherit" underline="none" sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0, flex: 1, minHeight: 44 }}>
          <UserAvatar userId={peer._id} username={peer.username} size={36} online={isOnline} />
          <Box sx={{ minWidth: 0 }}>
            <Typography component="h1" noWrap sx={{ fontWeight: 700, lineHeight: 1.3 }}>{peer.username}</Typography>
            {isOnline && <Typography variant="caption" color="textSecondary" component="p">Online</Typography>}
          </Box>
        </Link>
      ) : (
        <Skeleton width={140} height={28} />
      )}
    </Stack>
  );
}

function LoadingBubbles() {
  return (
    <Stack spacing={1.5} aria-busy="true">
      <WakingNotice />
      {[["60%", "flex-start"], ["45%", "flex-end"], ["70%", "flex-start"], ["35%", "flex-end"]].map(([width, alignSelf]) => (
        <Skeleton key={width} variant="rounded" width={width} height={42} sx={{ alignSelf, borderRadius: "18px" }} />
      ))}
    </Stack>
  );
}

export default function ConversationPage({ peerId }) {
  const { user } = useAuth();
  const showToast = useToast();
  const chat = useChat();
  const { loadChat, markRead, setOpenChat, send, retry, toggleHeart, unsend, tellTyping } = chat;
  const { status, error, peer, messages, peerReadAt } = chat.chats[peerId] ?? EMPTY_CHAT;
  const isTyping = chat.typing[peerId];
  const unread = chat.threads[peerId]?.unread ?? 0;
  const isVisible = usePageVisible();

  const { setBox, setContent, scrollToBottom, isAway } = useStickToBottom();
  const inputRef = useRef(null);
  const [replyTo, setReplyTo] = useState(null);
  const [menu, setMenu] = useState({ open: false, message: null });
  const [viewer, setViewer] = useState({ open: false, message: null });

  // Old messages appear at once. Only the ones that arrive while the page is open pop in.
  const openedAt = useRef(Date.now());

  useEffect(() => {
    setOpenChat(peerId);
    loadChat(peerId);
    return () => setOpenChat(null);
  }, [peerId, loadChat, setOpenChat]);

  useEffect(() => {
    if (status === "ready" && isVisible && unread > 0) markRead(peerId);
  }, [status, isVisible, unread, peerId, markRead]);

  // If the message I'm replying to is unsent meanwhile, stop replying to it.
  const replyTarget = replyTo && messages.find((m) => m._id === replyTo._id && !m.unsent);
  const items = useMemo(() => layoutMessages(messages, user._id, peerReadAt), [messages, user._id, peerReadAt]);

  const openMenu = useCallback((message) => setMenu({ open: true, message }), []);
  const openImage = useCallback((message) => setViewer({ open: true, message }), []);
  const heart = useCallback((message) => toggleHeart(peerId, message), [toggleHeart, peerId]);
  const retrySend = useCallback((message) => retry(peer, message), [retry, peer]);

  function handleSend(details) {
    send(peer, { ...details, replyTo: replyTarget });
    setReplyTo(null);
    scrollToBottom(); // always show my own new message
  }

  function startReply(message) {
    setReplyTo(message);
    // Wait until the menu has closed, because it gives the focus back when it does.
    setTimeout(() => inputRef.current?.focus(), 250);
  }

  async function copy(message) {
    try {
      await navigator.clipboard.writeText(message.text);
      showToast("Copied");
    } catch {
      showToast("Couldn't copy the message");
    }
  }

  return (
    <>
      <Header peer={peer} isOnline={chat.online[peerId]} />
      <Box sx={{ position: "relative", flex: 1, minHeight: 0 }}>
        <Box ref={setBox} component="main" data-testid="messages" sx={{ height: "100%", overflowX: "hidden", overflowY: "auto", overscrollBehavior: "contain" }}>
          <Box ref={setContent} sx={{ p: 2 }}>
            {status === "loading" && <LoadingBubbles />}
            {status === "error" && <Message title="Couldn't open this chat" text={error} actionLabel="Try again" onAction={() => loadChat(peerId)} />}
            {status === "ready" && messages.length === 0 && <Message title={`Say hello to ${peer.username}`} text="Send a message or a photo." />}
            {status === "ready" && (
              <Stack component="ul" aria-live="polite" sx={{ m: 0, p: 0, listStyle: "none" }}>
                {items.map((item) => [
                  item.day && (
                    <Typography key={`day-${item.message._id}`} component="li" variant="caption" color="textSecondary" sx={{ alignSelf: "center", py: 1.5, fontWeight: 700 }}>
                      {item.day}
                    </Typography>
                  ),
                  <MessageBubble
                    key={item.message._id}
                    item={item}
                    animate={new Date(item.message.at) > openedAt.current}
                    onHeart={heart}
                    onMenu={openMenu}
                    onOpenImage={openImage}
                    onRetry={retrySend}
                  />,
                ])}
                {isTyping && <TypingDots username={peer.username} />}
              </Stack>
            )}
          </Box>
        </Box>
        {isAway && status === "ready" && (
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<DownIcon />}
            onClick={scrollToBottom}
            sx={{ position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)", borderRadius: "22px", bgcolor: "background.paper", borderColor: "divider", "&:hover": { bgcolor: "background.paper" } }}
          >
            Latest
          </Button>
        )}
      </Box>
      {status === "ready" && (
        <MessageInput
          key={peerId}
          inputRef={inputRef}
          replyTo={replyTarget}
          onCancelReply={() => setReplyTo(null)}
          onSend={handleSend}
          onTyping={() => tellTyping(peerId)}
        />
      )}
      <MessageMenu
        {...menu}
        myId={user._id}
        onClose={() => setMenu((old) => ({ ...old, open: false }))}
        onReply={startReply}
        onCopy={copy}
        onHeart={heart}
        onUnsend={(message) => unsend(peerId, message)}
      />
      <ImageViewer {...viewer} onClose={() => setViewer((old) => ({ ...old, open: false }))} />
    </>
  );
}
