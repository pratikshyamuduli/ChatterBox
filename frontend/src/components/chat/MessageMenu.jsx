import { List, ListItemButton, ListItemIcon, ListItemText } from "@mui/material";
import CopyIcon from "@mui/icons-material/ContentCopyRounded";
import DeleteIcon from "@mui/icons-material/DeleteOutlineRounded";
import FavoriteIcon from "@mui/icons-material/FavoriteBorder";
import ReplyIcon from "@mui/icons-material/ReplyRounded";
import BottomSheet from "../BottomSheet.jsx";

// Heart is here too, for people who can't double-tap.
export default function MessageMenu({ message, open, myId, onClose, onReply, onCopy, onHeart, onUnsend }) {
  const choose = (action) => () => {
    onClose();
    action(message);
  };
  const isMine = message?.from === myId;
  const choices = message
    ? [
        { label: "Reply", Icon: ReplyIcon, action: onReply },
        { label: message.heartedBy.includes(myId) ? "Remove heart" : "Heart", Icon: FavoriteIcon, action: onHeart },
        message.text && { label: "Copy", Icon: CopyIcon, action: onCopy },
        isMine && { label: "Unsend", Icon: DeleteIcon, action: onUnsend, color: "error.main" },
      ].filter(Boolean)
    : [];

  return (
    <BottomSheet open={open} onClose={onClose} title="Message">
      <List>
        {choices.map(({ label, Icon, action, color }) => (
          <ListItemButton key={label} onClick={choose(action)} sx={{ minHeight: 48, color }}>
            <ListItemIcon sx={{ color: color ?? "text.secondary" }}><Icon /></ListItemIcon>
            <ListItemText primary={label} />
          </ListItemButton>
        ))}
      </List>
    </BottomSheet>
  );
}
