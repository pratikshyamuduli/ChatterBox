import { useRef, useState } from "react";
import { Box } from "@mui/material";
import FavoriteIcon from "@mui/icons-material/Favorite";
import { AnimatePresence, motion } from "motion/react";
import { feedImage } from "../utils/format.js";

const DOUBLE_TAP_MS = 300;

export default function PostImage({ url, username, onDoubleTap }) {
  const lastTap = useRef(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [showHeart, setShowHeart] = useState(false);

  // Two clicks close together. This works the same for a mouse and a finger.
  function handleTap() {
    const now = Date.now();
    const isDouble = now - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = isDouble ? 0 : now;
    if (isDouble && onDoubleTap()) setShowHeart(true);
  }

  return (
    <Box
      onClick={handleTap}
      sx={{ position: "relative", display: "grid", bgcolor: "action.hover", touchAction: "manipulation", userSelect: "none" }}
    >
      <Box
        component="img"
        src={feedImage(url)}
        alt={`Shared by ${username}`}
        loading="lazy"
        draggable={false}
        onLoad={() => setIsLoaded(true)}
        // Until the real size is known, keep some space so the page doesn't jump as much.
        sx={{ width: "100%", maxHeight: 460, objectFit: "cover", aspectRatio: isLoaded ? "auto" : "4 / 3" }}
      />
      <AnimatePresence>
        {showHeart && (
          <Box
            component={motion.div}
            data-testid="big-heart"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "backOut" }}
            onAnimationComplete={() => setShowHeart(false)}
            sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none" }}
          >
            <FavoriteIcon sx={{ fontSize: 96, color: "like.main" }} />
          </Box>
        )}
      </AnimatePresence>
    </Box>
  );
}
