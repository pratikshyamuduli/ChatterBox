import { useState } from "react";
import { Chip, Stack } from "@mui/material";
import Composer from "../components/Composer.jsx";
import DiscoverRow from "../components/profile/DiscoverRow.jsx";
import PostList from "../components/PostList.jsx";
import { usePosts } from "../hooks/usePosts.js";
import { useScroller } from "../layout/frameContext.js";

const SORTS = [
  { value: "latest", label: "Latest" },
  { value: "liked", label: "Most liked" },
  { value: "commented", label: "Most commented" },
];

export default function FeedPage() {
  const [sort, setSort] = useState("latest");
  const list = usePosts("/posts", sort);
  const scroller = useScroller();

  function handlePosted(post) {
    scroller?.scrollTo(0, 0);
    // The other lists are sorted by likes or comments, so go to Latest, which loads the new post.
    if (sort === "latest" && list.status !== "error") list.addPost(post);
    else if (sort === "latest") list.retry();
    else setSort("latest");
  }

  return (
    <>
      <Composer onPosted={handlePosted} />
      <Stack
        direction="row"
        spacing={1}
        role="group"
        aria-label="Sort posts"
        // On very narrow screens the chips scroll sideways instead of breaking the page.
        sx={{ mx: -2, px: 2, py: 1.5, overflowX: "auto", scrollbarWidth: "none" }}
      >
        {SORTS.map(({ value, label }) => {
          const isActive = value === sort;
          return (
            <Chip
              key={value}
              label={label}
              aria-pressed={isActive}
              color={isActive ? "primary" : "default"}
              variant={isActive ? "filled" : "outlined"}
              onClick={() => setSort(value)}
            />
          );
        })}
      </Stack>
      <PostList
        list={list}
        emptyTitle="Nothing here yet"
        emptyText="Be the first to share a thought or a photo."
        extra={<DiscoverRow />}
      />
    </>
  );
}
