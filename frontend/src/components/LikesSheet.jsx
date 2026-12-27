import { List, ListItemButton, ListItemText } from "@mui/material";
import { Link } from "react-router-dom";
import BottomSheet from "./BottomSheet.jsx";
import Message from "./Message.jsx";
import UserAvatar from "./UserAvatar.jsx";

export default function LikesSheet({ post, open, onClose }) {
  const likes = post?.likes ?? [];
  return (
    <BottomSheet open={open} onClose={onClose} title="Liked by">
      {likes.length === 0 && <Message title="No likes yet" text="Be the first to like this post." />}
      <List sx={{ overflowY: "auto", overscrollBehavior: "contain" }}>
        {likes.map((like) => (
          <ListItemButton key={like.user} component={Link} to={`/u/${like.user}`} onClick={onClose} sx={{ gap: 1.5 }}>
            <UserAvatar userId={like.user} username={like.username} size={36} />
            <ListItemText primary={like.username} />
          </ListItemButton>
        ))}
      </List>
    </BottomSheet>
  );
}
