import { memo, useEffect, useState } from "react";
import { Box, Button, Card, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import UserAvatar from "../UserAvatar.jsx";

function PersonCard({ person }) {
  const { _id, username, name, headline } = person;
  return (
    <Card component="li" sx={{ width: 156, flexShrink: 0, p: 1.5, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <UserAvatar userId={_id} username={username} size={56} />
      <Typography noWrap sx={{ fontWeight: 700, width: "100%", mt: 1 }}>{name || username}</Typography>
      {/* Always two lines high, so the buttons line up */}
      <Typography
        variant="body2"
        color="textSecondary"
        sx={{ width: "100%", height: "2.9em", mb: 1, overflow: "hidden", overflowWrap: "anywhere", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}
      >
        {headline || `@${username}`}
      </Typography>
      <Button component={Link} to={`/u/${_id}`} color="secondary" fullWidth aria-label={`View profile of ${name || username}`} sx={{ mt: "auto", px: 0 }}>
        View profile
      </Button>
    </Card>
  );
}

// An extra, not the main content: if it can't be loaded, the feed simply goes on without it.
export default memo(function DiscoverRow() {
  const [people, setPeople] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/users/suggested", { signal: controller.signal })
      .then(({ data }) => setPeople(data.users))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (people.length === 0) return null;
  return (
    <Box component="section" aria-label="People to discover" sx={{ pt: 0.5, pb: 2 }}>
      <Typography variant="h2" sx={{ mb: 1 }}>People to discover</Typography>
      {/* Goes to the edges of the screen, and scrolls sideways on its own */}
      <Stack component="ul" direction="row" spacing={1.5} sx={{ mx: -2, my: 0, px: 2, listStyle: "none", overflowX: "auto", overscrollBehaviorX: "contain", scrollbarWidth: "thin" }}>
        {people.map((person) => <PersonCard key={person._id} person={person} />)}
      </Stack>
    </Box>
  );
});
