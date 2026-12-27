import { memo } from "react";
import { Box, ButtonBase, Stack, Typography } from "@mui/material";
import FavoriteIcon from "@mui/icons-material/Favorite";
import { motion } from "motion/react";
import { useMessageGestures } from "../../hooks/useMessageGestures.js";
import { feedImage } from "../../utils/format.js";

const bubbleStyles = ({ isMine, isUnsent, isFirstInGroup }) => ({
  position: "relative",
  minWidth: 0,
  maxWidth: "100%",
  borderRadius: "18px",
  // The first bubble of a group has a small corner that points at its owner.
  ...(isFirstInGroup && (isMine ? { borderTopRightRadius: "6px" } : { borderTopLeftRadius: "6px" })),
  border: 1,
  borderColor: isMine && !isUnsent ? "primary.main" : "divider",
  bgcolor: isUnsent ? "transparent" : isMine ? "primary.main" : "background.paper",
  color: isUnsent ? "text.secondary" : isMine ? "primary.contrastText" : "text.primary",
  overflowWrap: "anywhere",
  touchAction: "manipulation",
  userSelect: "none", // a double tap or long press should not select text; the menu has Copy
  WebkitTouchCallout: "none",
  cursor: "default",
});

function Hearts({ count }) {
  return (
    <Stack
      component={motion.span}
      direction="row"
      role="img"
      aria-label={count > 1 ? `${count} hearts` : "Hearted"}
      initial={{ scale: 0.4 }}
      animate={{ scale: 1 }}
      transition={{ duration: 0.2, ease: "backOut" }}
      sx={{
        position: "absolute", right: 8, bottom: -12, alignItems: "center", gap: 0.25, px: 0.5, height: 20,
        borderRadius: "10px", border: 1, borderColor: "divider", bgcolor: "background.paper", color: "text.primary",
      }}
    >
      <FavoriteIcon sx={{ fontSize: 13, color: "like.main" }} />
      {count > 1 && <Typography variant="caption" sx={{ lineHeight: 1 }}>{count}</Typography>}
    </Stack>
  );
}

export default memo(function MessageBubble({ item, animate, onHeart, onMenu, onOpenImage, onRetry }) {
  const { message, isMine, isFirstInGroup, time, receipt } = item;
  const { unsent, status, replyTo, text } = message;
  const image = message.localUrl || (message.imageUrl && feedImage(message.imageUrl));
  const canAct = !unsent && !status;

  const gestures = useMessageGestures({
    onTap: () => image && onOpenImage(message),
    onDoubleTap: () => canAct && onHeart(message),
    onMenu: () => canAct && onMenu(message),
  });

  let note = receipt || "";
  if (status === "sending") note = message.file ? `Sending ${message.progress}%` : "Sending";

  return (
    <Stack
      component={motion.li}
      initial={animate ? { opacity: 0, scale: 0.92, y: 8 } : false}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      style={{ originX: isMine ? 1 : 0 }}
      sx={{ alignItems: isMine ? "flex-end" : "flex-start", alignSelf: isMine ? "flex-end" : "flex-start", maxWidth: "80%", mt: isFirstInGroup ? 1.25 : 0.375 }}
    >
      <Box
        {...gestures}
        role="group"
        tabIndex={canAct ? 0 : undefined}
        data-message={message._id}
        aria-label={canAct ? `${isMine ? "Your message" : "Message"}: ${text || "Photo"}. Press Enter for options.` : undefined}
        sx={{ ...bubbleStyles({ isMine, isUnsent: unsent, isFirstInGroup }), mb: message.heartedBy.length ? 1.5 : 0, opacity: status ? 0.75 : 1 }}
      >
        {replyTo && (
          <Typography
            variant="body2"
            noWrap
            sx={{ mx: 1, mt: 1, px: 1, py: 0.5, borderLeft: 3, borderColor: "currentColor", borderRadius: "6px", bgcolor: "rgba(127, 110, 60, 0.18)" }}
          >
            {replyTo.preview || "Message unsent"}
          </Typography>
        )}
        {image && (
          <Box
            component="img"
            src={image}
            alt={isMine ? "Photo you sent" : "Photo you received"}
            draggable={false}
            sx={{ display: "block", width: 230, maxWidth: "100%", minHeight: 80, maxHeight: 300, objectFit: "cover", borderRadius: replyTo ? "12px" : "inherit", cursor: "zoom-in", mt: replyTo ? 1 : 0 }}
          />
        )}
        {(text || unsent) && (
          <Typography sx={{ px: 1.75, py: 1, whiteSpace: "pre-wrap", fontStyle: unsent ? "italic" : "normal" }}>
            {unsent ? "Message unsent" : text}
          </Typography>
        )}
        {message.heartedBy.length > 0 && <Hearts count={message.heartedBy.length} />}
      </Box>

      {status === "failed" ? (
        <ButtonBase onClick={() => onRetry(message)} sx={{ minHeight: 44, px: 1, borderRadius: 1 }}>
          <Typography variant="caption" color="error" sx={{ fontWeight: 700 }}>Failed, tap to retry</Typography>
        </ButtonBase>
      ) : (
        (note || time) && (
          <Typography variant="caption" color="textSecondary" sx={{ px: 0.5, mt: 0.25 }}>
            {[time, note].filter(Boolean).join(" · ")}
          </Typography>
        )
      )}
    </Stack>
  );
});
