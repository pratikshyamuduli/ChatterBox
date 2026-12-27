import { useState } from "react";
import { Box, Button, Card, List, ListItemButton, Skeleton, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/AddRounded";
import { Link } from "react-router-dom";
import NewChatSheet from "../components/chat/NewChatSheet.jsx";
import Message from "../components/Message.jsx";
import UserAvatar from "../components/UserAvatar.jsx";
import WakingNotice from "../components/WakingNotice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useChat } from "../context/ChatContext.jsx";
import { previewText } from "../utils/chat.js";
import { timeAgo } from "../utils/format.js";

function ChatRow({ thread, isOnline, isTyping, myId }) {
  const { peer, lastMessage, unread, updatedAt } = thread;
  const prefix = lastMessage?.from === myId ? "You: " : "";
  const weight = unread ? 700 : 400;
  return (
    <ListItemButton component={Link} to={`/chat/${peer._id}`} divider sx={{ gap: 1.5, minHeight: 72 }}>
      <UserAvatar userId={peer._id} username={peer.username} size={44} online={isOnline} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "baseline" }}>
          <Typography noWrap sx={{ flex: 1, fontWeight: 700 }}>{peer.username}</Typography>
          <Typography variant="caption" color="textSecondary">{timeAgo(updatedAt)}</Typography>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography variant="body2" noWrap color={unread ? "textPrimary" : "textSecondary"} sx={{ flex: 1, fontWeight: weight }}>
            {isTyping ? "Typing" : prefix + previewText(lastMessage)}
          </Typography>
          {unread > 0 && (
            <Box role="img" aria-label={`${unread} unread`} sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "secondary.main" }} />
          )}
        </Stack>
      </Box>
    </ListItemButton>
  );
}

export default function ChatListPage() {
  const { user } = useAuth();
  const { listStatus, listError, threadList, online, typing, loadList } = useChat();
  const [isSearching, setIsSearching] = useState(false);

  return (
    <>
      <Stack direction="row" sx={{ alignItems: "center", mb: 1.5 }}>
        <Typography variant="h2" component="h1" sx={{ flex: 1 }}>Chats</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setIsSearching(true)}>New chat</Button>
      </Stack>

      {listStatus === "loading" && (
        <Stack spacing={1.5} aria-busy="true">
          <WakingNotice />
          {[0, 1, 2].map((n) => <Skeleton key={n} variant="rounded" height={72} sx={{ borderRadius: "16px" }} />)}
        </Stack>
      )}
      {listStatus === "error" && <Message title="Couldn't load chats" text={listError} actionLabel="Try again" onAction={loadList} />}
      {listStatus === "ready" && threadList.length === 0 && (
        <Message title="No chats yet" text="Find someone by username and say hello." />
      )}
      {threadList.length > 0 && (
        <Card>
          <List disablePadding sx={{ "& > :last-child": { borderBottom: 0 } }}>
            {threadList.map((thread) => (
              <ChatRow key={thread.peer._id} thread={thread} myId={user._id} isOnline={online[thread.peer._id]} isTyping={typing[thread.peer._id]} />
            ))}
          </List>
        </Card>
      )}
      <NewChatSheet open={isSearching} onClose={() => setIsSearching(false)} />
    </>
  );
}
