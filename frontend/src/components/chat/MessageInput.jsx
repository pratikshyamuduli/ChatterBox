import { useRef, useState } from "react";
import { Alert, Box, IconButton, Stack, TextField, Typography } from "@mui/material";
import AddPhotoIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import CloseIcon from "@mui/icons-material/CloseRounded";
import SendIcon from "@mui/icons-material/SendRounded";
import { previewText } from "../../utils/chat.js";
import { IMAGE_ACCEPT, validateImage } from "../../utils/validate.js";
import ImagePreview from "../ImagePreview.jsx";

const MAX_LENGTH = 1000;
const hasMouse = () => window.matchMedia("(pointer: fine)").matches;

export default function MessageInput({ replyTo, onCancelReply, onSend, onTyping, inputRef }) {
  const fileInput = useRef(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const isEmpty = !text.trim() && !file;

  function chooseFile(event) {
    const chosen = event.target.files[0];
    event.target.value = "";
    if (!chosen) return;
    const problem = validateImage(chosen);
    setError(problem);
    if (!problem) setFile(chosen);
  }

  function submit(event) {
    event.preventDefault();
    if (isEmpty) return;
    onSend({ text: text.trim(), file });
    setText("");
    setFile(null);
    setError("");
  }

  function handleKeyDown(event) {
    // On a laptop Enter sends. On a phone it starts a new line, like other chat apps.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && hasMouse()) submit(event);
  }

  return (
    <Box
      component="form"
      onSubmit={submit}
      sx={{ flexShrink: 0, p: 1, pb: "calc(8px + env(safe-area-inset-bottom))", borderTop: 1, borderColor: "divider", bgcolor: "background.paper" }}
    >
      {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 1 }}>{error}</Alert>}
      {replyTo && (
        <Stack direction="row" sx={{ alignItems: "center", pl: 1.5, mb: 1, borderLeft: 3, borderColor: "primary.main" }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="caption" color="textSecondary">Replying to</Typography>
            <Typography variant="body2" noWrap>{previewText(replyTo)}</Typography>
          </Box>
          <IconButton onClick={onCancelReply} aria-label="Cancel reply"><CloseIcon /></IconButton>
        </Stack>
      )}
      {file && <Box sx={{ mb: 1 }}><ImagePreview file={file} onRemove={() => setFile(null)} maxHeight={160} /></Box>}
      <Stack direction="row" spacing={0.5} sx={{ alignItems: "flex-end" }}>
        <input ref={fileInput} type="file" accept={IMAGE_ACCEPT} hidden onChange={chooseFile} />
        <IconButton color="secondary" aria-label="Add photo" onClick={() => fileInput.current.click()}><AddPhotoIcon /></IconButton>
        <TextField
          inputRef={inputRef}
          multiline
          maxRows={4}
          size="small"
          placeholder="Message"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (event.target.value) onTyping();
          }}
          onKeyDown={handleKeyDown}
          slotProps={{ input: { sx: { minHeight: 44, borderRadius: "22px", px: 2 } }, htmlInput: { maxLength: MAX_LENGTH, "aria-label": "Message" } }}
        />
        <IconButton
          type="submit"
          aria-label="Send"
          disabled={isEmpty}
          onPointerDown={(event) => event.preventDefault()} // keep the phone keyboard open after sending
          sx={{ bgcolor: "primary.main", color: "primary.contrastText", "&:hover": { bgcolor: "primary.main" }, "&.Mui-disabled": { bgcolor: "action.disabledBackground" } }}
        >
          <SendIcon />
        </IconButton>
      </Stack>
      {text.length > MAX_LENGTH - 100 && (
        <Typography variant="caption" color="textSecondary" sx={{ display: "block", textAlign: "right", pt: 0.5 }}>{text.length} / {MAX_LENGTH}</Typography>
      )}
    </Box>
  );
}
