import { memo } from "react";
import { Box, Button, Card, IconButton, Link, Stack, Typography } from "@mui/material";
import CommentIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import { motion } from "motion/react";
import { Link as RouterLink } from "react-router-dom";
import { useLike } from "../hooks/useLike.js";
import { countLabel, timeAgo } from "../utils/format.js";
import PostImage from "./PostImage.jsx";
import UserAvatar from "./UserAvatar.jsx";

// memo: when one post changes, the others are not drawn again.
export default memo(function PostCard({ post, updatePost, openSheet }) {
  const { popped, setLiked } = useLike(post, updatePost);
  const { author, liked } = post;

  function likeFromImage() {
    setLiked(true); // a double tap only ever likes, it never removes a like
    return true;
  }

  return (
    <Card component="article">
      <Link
        component={RouterLink}
        to={`/u/${author._id}`}
        color="inherit"
        underline="none"
        sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, pt: 2, pb: 1.5 }}
      >
        <UserAvatar userId={author._id} username={author.username} />
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 700, lineHeight: 1.3 }}>{author.username}</Typography>
          <Typography
            component="time"
            dateTime={post.createdAt}
            title={new Date(post.createdAt).toLocaleString()}
            variant="body2"
            color="textSecondary"
          >
            {timeAgo(post.createdAt)}
          </Typography>
        </Box>
      </Link>

      {post.text && (
        <Typography sx={{ px: 2, pb: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{post.text}</Typography>
      )}
      {post.imageUrl && <PostImage url={post.imageUrl} username={author.username} onDoubleTap={likeFromImage} />}

      <Stack direction="row" sx={{ alignItems: "center", px: 1, py: 0.5 }}>
        <IconButton
          aria-label={liked ? "Unlike" : "Like"}
          aria-pressed={Boolean(liked)}
          onClick={() => setLiked(!liked)}
          sx={{ color: liked ? "like.main" : "text.secondary" }}
        >
          {/* A new key restarts the pop each time the heart changes */}
          <motion.span
            key={String(Boolean(liked))}
            initial={popped && liked ? { scale: 0.5 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.25, ease: "backOut" }}
            style={{ display: "flex" }}
          >
            {liked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
          </motion.span>
        </IconButton>
        <Button color="inherit" onClick={() => openSheet("likes", post._id)} sx={{ px: 1, minWidth: 44 }}>
          {countLabel(post.likeCount, "like")}
        </Button>
        <Button
          color="inherit"
          startIcon={<CommentIcon sx={{ color: "text.secondary" }} />}
          onClick={() => openSheet("comments", post._id)}
          sx={{ px: 1, ml: "auto" }}
        >
          {countLabel(post.commentCount, "comment")}
        </Button>
      </Stack>
    </Card>
  );
});
