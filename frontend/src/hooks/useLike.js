import { useRef, useState } from "react";
import { api, getErrorMessage } from "../api/client.js";
import { useAuth, useRequireLogin } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

// Instant likes: change the screen first, then tell the server, and undo if that fails.
export function useLike(post, updatePost) {
  const { user } = useAuth();
  const requireLogin = useRequireLogin();
  const showToast = useToast();
  const isBusy = useRef(false);
  const [popped, setPopped] = useState(false); // the heart only pops after a tap, not when the page loads

  async function setLiked(liked) {
    if (!requireLogin()) return;
    if (isBusy.current || Boolean(post.liked) === liked) return; // ignore taps while a request is running
    isBusy.current = true;
    setPopped(true);

    const before = { liked: post.liked, likeCount: post.likeCount, likes: post.likes };
    const others = post.likes.filter((like) => like.user !== user._id);
    updatePost(post._id, () => ({
      liked,
      likeCount: post.likeCount + (liked ? 1 : -1),
      likes: liked ? [...others, { user: user._id, username: user.username }] : others,
    }));

    try {
      const { data } = await api[liked ? "put" : "delete"](`/posts/${post._id}/like`);
      updatePost(post._id, () => data); // the server knows about other people's likes too
    } catch (error) {
      updatePost(post._id, () => before);
      showToast(getErrorMessage(error));
    } finally {
      isBusy.current = false;
    }
  }

  return { popped, setLiked };
}
