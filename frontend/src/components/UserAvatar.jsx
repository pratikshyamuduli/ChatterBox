import { Avatar, Box } from "@mui/material";
import { useAvatar } from "../api/avatars.js";
import { avatarImage } from "../utils/format.js";

const COLOURS = ["#FFE59A", "#FFC21A", "#F0A92B"]; // the three sides of the logo's cube

// The person's photo, or their initial when there is no photo or it can't be loaded.
// `src` is only for previewing a photo that is not saved yet.
export default function UserAvatar({ userId, username, size = 40, online = false, src }) {
  const saved = useAvatar(userId);
  const photo = src ?? (saved && avatarImage(saved, size));
  const sum = [...username].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  const avatar = (
    <Avatar
      aria-hidden
      src={photo || undefined}
      slotProps={{ img: { alt: "", draggable: false } }}
      sx={{ width: size, height: size, fontSize: size * 0.42, fontWeight: 700, color: "#241C0C", bgcolor: COLOURS[sum % 3] }}
    >
      {username[0].toUpperCase()}
    </Avatar>
  );
  if (!online) return avatar;
  return (
    <Box sx={{ position: "relative", flexShrink: 0 }}>
      {avatar}
      <Box
        role="img"
        aria-label="Online"
        sx={{ position: "absolute", right: 0, bottom: 0, width: 12, height: 12, borderRadius: "50%", bgcolor: "online.main", border: 2, borderColor: "background.paper", boxSizing: "content-box", transform: "translate(2px, 2px)" }}
      />
    </Box>
  );
}
