import { Box, Dialog, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/CloseRounded";
import { useFrame } from "../../layout/frameContext.js";
import { feedImage, fullImage } from "../../utils/format.js";

// Fills the phone frame, not the whole browser window.
export default function ImageViewer({ message, open, onClose }) {
  const frame = useFrame();
  const url = message && (message.localUrl || (message.imageUrl && fullImage(message.imageUrl)));
  // The smaller version is already on this device, so show it until the big one has loaded.
  const placeholder = message?.imageUrl && !message.localUrl ? `url("${feedImage(message.imageUrl)}")` : "none";
  if (!frame) return null;
  return (
    <Dialog
      open={open && Boolean(url)}
      onClose={onClose}
      container={frame}
      fullScreen
      disableScrollLock
      aria-label="Photo"
      slotProps={{ paper: { sx: { bgcolor: "#171309", backgroundImage: "none" } } }}
    >
      <Box
        component="img"
        src={url}
        alt="Full size"
        onClick={onClose}
        style={{ backgroundImage: placeholder }}
        sx={{ width: "100%", height: "100%", objectFit: "contain", backgroundSize: "contain", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}
      />
      <IconButton
        onClick={onClose}
        aria-label="Close photo"
        sx={{ position: "absolute", top: "calc(12px + env(safe-area-inset-top))", right: 12, color: "#FFF7E0", bgcolor: "rgba(36, 28, 12, 0.8)", "&:hover": { bgcolor: "#241C0C" } }}
      >
        <CloseIcon />
      </IconButton>
    </Dialog>
  );
}
