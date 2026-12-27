import { useId } from "react";
import { Drawer, IconButton, Stack, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/CloseRounded";
import { useFrame } from "../layout/frameContext.js";

// A panel that slides up inside the phone frame.
export default function BottomSheet({ open, onClose, title, height, children }) {
  const frame = useFrame();
  const titleId = useId();
  if (!frame) return null; // the frame exists only after the first render

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      container={frame}
      disableScrollLock // the page behind scrolls in its own box, so there is nothing to lock
      slotProps={{
        paper: {
          "aria-labelledby": titleId,
          sx: {
            height,
            maxHeight: "88%",
            borderRadius: "20px 20px 0 0",
            boxShadow: "none",
            borderTop: 1,
            borderColor: "divider",
            pb: "env(safe-area-inset-bottom)",
          },
        },
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", pl: 2, pr: 1, py: 1, borderBottom: 1, borderColor: "divider" }}>
        <Typography id={titleId} variant="h2" sx={{ flex: 1 }}>{title}</Typography>
        <IconButton onClick={onClose} color="inherit" aria-label="Close">
          <CloseIcon />
        </IconButton>
      </Stack>
      {children}
    </Drawer>
  );
}
