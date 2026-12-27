import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, ButtonBase, Card, IconButton, LinearProgress, Stack, TextField, Typography } from "@mui/material";
import AddPhotoIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import CloseIcon from "@mui/icons-material/CloseRounded";
import { api, getErrorMessage } from "../api/client.js";
import { useAuth, useRequireLogin } from "../context/AuthContext.jsx";
import { IMAGE_ACCEPT, validateImage } from "../utils/validate.js";
import BottomSheet from "./BottomSheet.jsx";
import UserAvatar from "./UserAvatar.jsx";
import WakingNotice from "./WakingNotice.jsx";

const MAX_LENGTH = 1000;

function ImagePreview({ file, onRemove, disabled }) {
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
          sx={{ display: "block", width: "100%", maxHeight: 240, objectFit: "cover", borderRadius: "12px" }}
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

// The "What's on your mind?" box, and the sheet it opens.
export default function Composer({ onPosted }) {
  const { user } = useAuth();
  const requireLogin = useRequireLogin();
  const fileInput = useRef(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [progress, setProgress] = useState(0);
  const isEmpty = !text.trim() && !file;

  function chooseFile(event) {
    const chosen = event.target.files[0];
    event.target.value = ""; // so the same file can be picked again after removing it
    if (!chosen) return;
    const problem = validateImage(chosen);
    setError(problem);
    if (!problem) setFile(chosen);
  }

  async function submit(event) {
    event.preventDefault();
    if (isEmpty || isPosting) return;
    setIsPosting(true);
    setError("");
    setProgress(0);

    const form = new FormData();
    form.append("text", text.trim());
    if (file) form.append("image", file);
    try {
      const { data } = await api.post("/posts", form, {
        timeout: 180_000, // photos can be slow on mobile data
        onUploadProgress: (sent) => setProgress(Math.round((sent.progress ?? 0) * 100)),
      });
      setText("");
      setFile(null);
      setOpen(false);
      onPosted(data.post);
    } catch (err) {
      setError(getErrorMessage(err)); // the text and image stay, so nothing is lost
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <>
      <Card>
        <ButtonBase
          onClick={() => requireLogin() && setOpen(true)}
          sx={{ width: "100%", minHeight: 72, gap: 1.5, px: 2, justifyContent: "flex-start", textAlign: "left" }}
        >
          {user && <UserAvatar username={user.username} />}
          <Typography color="textSecondary" sx={{ flex: 1 }}>What's on your mind?</Typography>
          <AddPhotoIcon color="secondary" />
        </ButtonBase>
      </Card>

      <BottomSheet open={open} onClose={() => !isPosting && setOpen(false)} title="New post">
        <Stack component="form" spacing={2} onSubmit={submit} sx={{ p: 2, overflowY: "auto" }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            multiline
            minRows={4}
            maxRows={8}
            autoFocus
            placeholder="What's on your mind?"
            value={text}
            disabled={isPosting}
            onChange={(event) => setText(event.target.value)}
            helperText={`${text.length} / ${MAX_LENGTH}`}
            slotProps={{
              htmlInput: { maxLength: MAX_LENGTH, "aria-label": "Post text" },
              formHelperText: { sx: { textAlign: "right" } },
            }}
          />
          {file && <ImagePreview file={file} onRemove={() => setFile(null)} disabled={isPosting} />}
          {isPosting && (
            <Box>
              {/* At 100% the file has arrived and the server is still saving it, so show a moving bar */}
              <LinearProgress
                color="secondary"
                aria-label="Upload progress"
                variant={file && progress < 100 ? "determinate" : "indeterminate"}
                value={progress}
              />
              <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                {file && progress < 100 ? `Uploading ${progress}%` : "Posting"}
              </Typography>
              <WakingNotice />
            </Box>
          )}
          <Stack direction="row" sx={{ justifyContent: "space-between" }}>
            <input ref={fileInput} type="file" accept={IMAGE_ACCEPT} hidden onChange={chooseFile} />
            <Button color="secondary" startIcon={<AddPhotoIcon />} disabled={isPosting} onClick={() => fileInput.current.click()}>
              {file ? "Change photo" : "Add photo"}
            </Button>
            <Button type="submit" variant="contained" disabled={isEmpty || isPosting} sx={{ px: 4 }}>Post</Button>
          </Stack>
        </Stack>
      </BottomSheet>
    </>
  );
}
