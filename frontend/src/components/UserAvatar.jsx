import { Avatar, Box } from "@mui/material";

const COLOURS = ["#FFE59A", "#FFC21A", "#F0A92B"]; // the three sides of the logo's cube

// The same name always gets the same colour.
export default function UserAvatar({ username, size = 40, online = false }) {
  const sum = [...username].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  const avatar = (
    <Avatar
      aria-hidden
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
