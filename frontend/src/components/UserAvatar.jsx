import { Avatar } from "@mui/material";

const COLOURS = ["#FFE59A", "#FFC21A", "#F0A92B"]; // the three sides of the logo's cube

// The same name always gets the same colour.
export default function UserAvatar({ username, size = 40 }) {
  const sum = [...username].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return (
    <Avatar
      aria-hidden
      sx={{ width: size, height: size, fontSize: size * 0.42, fontWeight: 700, color: "#241C0C", bgcolor: COLOURS[sum % 3] }}
    >
      {username[0].toUpperCase()}
    </Avatar>
  );
}
