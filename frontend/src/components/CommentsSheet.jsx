import { useEffect, useRef, useState } from "react";
import { Box, Button, IconButton, Skeleton, Stack, TextField, Typography } from "@mui/material";
import SendIcon from "@mui/icons-material/SendRounded";
import { motion } from "motion/react";
import { api, getErrorMessage } from "../api/client.js";
import { useAuth, useRequireLogin } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { timeAgo } from "../utils/format.js";
import BottomSheet from "./BottomSheet.jsx";
import Message from "./Message.jsx";
import UserAvatar from "./UserAvatar.jsx";
import WakingNotice from "./WakingNotice.jsx";

const MAX_LENGTH = 500;

function Comment({ comment }) {
  return (
    <Stack
      component={motion.li}
      direction="row"
      spacing={1.5}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: comment.isSending ? 0.6 : 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <UserAvatar userId={comment.user} username={comment.username} size={36} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {comment.username}{" "}
          <Typography component="span" variant="caption" color="textSecondary">{timeAgo(comment.createdAt)}</Typography>
        </Typography>
        <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{comment.text}</Typography>
      </Box>
    </Stack>
  );
}

function Comments({ post, updatePost }) {
  const { user } = useAuth();
  const requireLogin = useRequireLogin();
  const showToast = useToast();
  const [comments, setComments] = useState(null); // null = still loading
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState("");
  const listRef = useRef(null);
  const postId = post._id;

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    api
      .get(`/posts/${postId}/comments`, { signal: controller.signal })
      .then(({ data }) => {
        setComments(data.comments);
        updatePost(postId, () => ({ commentCount: data.commentCount }));
      })
      .catch((err) => !controller.signal.aborted && setError(getErrorMessage(err)));
    return () => controller.abort();
  }, [postId, attempt, updatePost]);

  // Show it at once with a temporary id, then swap in the saved one, or take it back.
  async function send(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !comments) return;

    const draft = {
      _id: `draft-${Date.now()}`,
      user: user._id,
      username: user.username,
      text: trimmed,
      createdAt: new Date().toISOString(),
      isSending: true,
    };
    setComments((old) => [...old, draft]);
    updatePost(postId, (old) => ({ commentCount: old.commentCount + 1 }));
    setText("");
    requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight }));

    try {
      const { data } = await api.post(`/posts/${postId}/comments`, { text: trimmed });
      // Keep the temporary key, so React updates the same row instead of animating a new one.
      setComments((old) => old.map((c) => (c._id === draft._id ? { ...data.comment, key: draft._id } : c)));
    } catch (err) {
      setComments((old) => old.filter((c) => c._id !== draft._id));
      updatePost(postId, (old) => ({ commentCount: old.commentCount - 1 }));
      setText((current) => current || trimmed); // give the text back so it can be sent again
      showToast(getErrorMessage(err));
    }
  }

  return (
    <>
      <Box ref={listRef} sx={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>
        {error ? (
          <Message title="Couldn't load comments" text={error} actionLabel="Try again" onAction={() => setAttempt((n) => n + 1)} />
        ) : !comments ? (
          <Stack spacing={2} sx={{ p: 2 }}>
            <WakingNotice />
            {[0, 1, 2].map((n) => <Skeleton key={n} variant="rounded" height={44} />)}
          </Stack>
        ) : comments.length === 0 ? (
          <Message title="No comments yet" text="Start the conversation." />
        ) : (
          <Stack component="ul" spacing={2} sx={{ m: 0, p: 2, listStyle: "none" }}>
            {comments.map((comment) => <Comment key={comment.key ?? comment._id} comment={comment} />)}
          </Stack>
        )}
      </Box>

      <Box sx={{ p: 1.5, borderTop: 1, borderColor: "divider" }}>
        {user ? (
          <Stack component="form" direction="row" spacing={1} onSubmit={send} sx={{ alignItems: "center" }}>
            <TextField
              size="small"
              placeholder="Write a comment"
              value={text}
              onChange={(event) => setText(event.target.value)}
              slotProps={{ htmlInput: { maxLength: MAX_LENGTH, "aria-label": "Write a comment", enterKeyHint: "send" } }}
            />
            <IconButton type="submit" color="secondary" aria-label="Send comment" disabled={!text.trim() || !comments}>
              <SendIcon />
            </IconButton>
          </Stack>
        ) : (
          <Button variant="contained" fullWidth onClick={requireLogin}>Log in to comment</Button>
        )}
      </Box>
    </>
  );
}

export default function CommentsSheet({ post, updatePost, open, onClose }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Comments" height="75%">
      {post && <Comments key={post._id} post={post} updatePost={updatePost} />}
    </BottomSheet>
  );
}
