import { useEffect, useState } from "react";
import { Box, List, ListItemButton, ListItemText, Skeleton, Stack, TextField, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../../api/client.js";
import BottomSheet from "../BottomSheet.jsx";
import UserAvatar from "../UserAvatar.jsx";

const TYPING_PAUSE_MS = 250;

function PeopleSearch({ onClose }) {
  const [search, setSearch] = useState("");
  const [result, setResult] = useState({ status: "idle", users: [] });
  const wanted = search.trim();

  useEffect(() => {
    if (!wanted) return setResult({ status: "idle", users: [] });
    const controller = new AbortController();
    setResult((old) => ({ ...old, status: "loading" }));
    // Wait for a short pause in typing instead of searching for every letter.
    const timer = setTimeout(() => {
      api
        .get("/users", { params: { search: wanted }, signal: controller.signal })
        .then(({ data }) => setResult({ status: "ready", users: data.users }))
        .catch((error) => !controller.signal.aborted && setResult({ status: "error", users: [], error: getErrorMessage(error) }));
    }, TYPING_PAUSE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [wanted]);

  const { status, users, error } = result;
  let note = "";
  if (status === "idle") note = "Type a username to find someone.";
  else if (status === "error") note = error;
  else if (status === "ready" && users.length === 0) note = `Nobody found for "${wanted}".`;

  return (
    <>
      <Box sx={{ p: 2, pb: 1 }}>
        <TextField
          autoFocus
          size="small"
          placeholder="Search by username"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 20, "aria-label": "Search by username", autoCapitalize: "none", spellCheck: false } }}
        />
      </Box>
      {note && <Typography color="textSecondary" sx={{ p: 2, textAlign: "center", overflowWrap: "anywhere" }}>{note}</Typography>}
      {status === "loading" && users.length === 0 && (
        <Stack spacing={1.5} sx={{ p: 2 }}>{[0, 1].map((n) => <Skeleton key={n} variant="rounded" height={40} />)}</Stack>
      )}
      <List sx={{ overflowY: "auto", overscrollBehavior: "contain" }}>
        {users.map((person) => (
          <ListItemButton key={person._id} component={Link} to={`/chat/${person._id}`} onClick={onClose} sx={{ gap: 1.5 }}>
            <UserAvatar userId={person._id} username={person.username} />
            <ListItemText primary={person.username} secondary={person.name} slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }} />
          </ListItemButton>
        ))}
      </List>
    </>
  );
}

export default function NewChatSheet({ open, onClose }) {
  return (
    <BottomSheet open={open} onClose={onClose} title="New chat" height="75%">
      <PeopleSearch onClose={onClose} />
    </BottomSheet>
  );
}
