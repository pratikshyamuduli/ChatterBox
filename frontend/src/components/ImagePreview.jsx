import { useEffect, useState } from "react";
import { Box, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/CloseRounded";

// The picture someone picked, before it is uploaded. Used for posts and chat messages.
export default function ImagePreview({ file, onRemove, disabled, maxHeight = 240 }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl); // free the memory
  }, [file]);

  return (
    <Box sx={{ position: "relative" }}>
      {url && (
        <Box
          component="img"
          src={url}
          alt="Your selected image"
          sx={{ display: "block", width: "100%", maxHeight, objectFit: "cover", borderRadius: "12px" }}
        />
      )}
      <IconButton
        onClick={onRemove}
        disabled={disabled}
        aria-label="Remove image"
        sx={{ position: "absolute", top: 8, right: 8, bgcolor: "background.paper", "&:hover": { bgcolor: "background.paper" } }}
      >
        <CloseIcon />
      </IconButton>
    </Box>
  );
}
