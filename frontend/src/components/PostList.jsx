import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Stack } from "@mui/material";
import { motion, useReducedMotion } from "motion/react";
import { useScroller } from "../layout/frameContext.js";
import CommentsSheet from "./CommentsSheet.jsx";
import LikesSheet from "./LikesSheet.jsx";
import Message from "./Message.jsx";
import PostCard from "./PostCard.jsx";
import PostSkeleton from "./PostSkeleton.jsx";
import WakingNotice from "./WakingNotice.jsx";

// Starting position of a card: a new post opens up from nothing, first-load cards fade up.
function getEntrance(post, entrance) {
  if (post.isNew) return { opacity: 0, height: 0, y: -24 };
  if (entrance === "fade") return { opacity: 0, y: 12 };
  return false;
}

// An invisible line below the last post. When it is about to scroll into view, load more.
function LoadMoreLine({ onVisible }) {
  const lineRef = useRef(null);
  const scroller = useScroller();
  useEffect(() => {
    if (!scroller) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && onVisible(), {
      root: scroller,
      rootMargin: "0px 0px 500px 0px", // start early, so people rarely see a wait
    });
    observer.observe(lineRef.current);
    return () => observer.disconnect();
  }, [scroller, onVisible]);
  return <div ref={lineRef} style={{ height: 1 }} />;
}

const EXTRA_AFTER = 3;

// Draws whatever usePosts returns: loading, error, empty or the posts themselves.
// `extra` is shown after the third post, or at the end of a shorter list.
export default function PostList({ list, emptyTitle, emptyText, extra = null }) {
  const { status, posts, nextCursor, entrance, error, loadMore, retry, updatePost } = list;
  const reduceMotion = useReducedMotion();
  // One pair of sheets for the whole list. The post id stays while a sheet slides away.
  const [sheet, setSheet] = useState({ open: null, postId: null });
  const openSheet = useCallback((open, postId) => setSheet({ open, postId }), []);
  const closeSheet = () => setSheet((old) => ({ ...old, open: null }));
  const sheetPost = posts.find((post) => post._id === sheet.postId);

  if (status === "loading") {
    return (
      <Stack spacing={1.5} aria-busy="true">
        <WakingNotice />
        <PostSkeleton />
        <PostSkeleton />
      </Stack>
    );
  }
  if (status === "error") {
    return <Message title="Couldn't load posts" text={error} actionLabel="Try again" onAction={retry} />;
  }

  return (
    <>
      {posts.length === 0 && <Message title={emptyTitle} text={emptyText} />}
      {posts.map((post, index) => (
        <Fragment key={post._id}>
          {index === EXTRA_AFTER && extra}
          <motion.div
            initial={reduceMotion ? false : getEntrance(post, entrance)}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            transition={post.isNew ? { duration: 0.28, delay: 0.15 } : { duration: 0.2, delay: Math.min(index, 3) * 0.03 }}
          >
            <Box sx={{ pb: 1.5 }}>
              <PostCard post={post} updatePost={updatePost} openSheet={openSheet} />
            </Box>
          </motion.div>
        </Fragment>
      ))}
      {posts.length <= EXTRA_AFTER && extra}

      {status === "loadingMore" && <PostSkeleton />}
      {status === "moreError" && (
        <Button fullWidth color="secondary" onClick={loadMore}>Couldn't load more. Try again</Button>
      )}
      {status === "ready" && nextCursor && <LoadMoreLine onVisible={loadMore} />}

      <LikesSheet post={sheetPost} open={sheet.open === "likes"} onClose={closeSheet} />
      <CommentsSheet post={sheetPost} updatePost={updatePost} open={sheet.open === "comments"} onClose={closeSheet} />
    </>
  );
}
