import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, LinearProgress, Stack, TextField, Typography } from "@mui/material";
import { api, getErrorMessage } from "../../api/client.js";
import { DEMO } from "../../config.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { IMAGE_ACCEPT, validateImage } from "../../utils/validate.js";
import BottomSheet from "../BottomSheet.jsx";
import ConnectGoogle from "../google/ConnectGoogle.jsx";
import UserAvatar from "../UserAvatar.jsx";
import PhotoCropper from "./PhotoCropper.jsx";

const FIELDS = [
  { name: "name", label: "Name", max: 50, autoComplete: "name" },
  { name: "headline", label: "Headline", max: 80, placeholder: "What you do, in a few words" },
  { name: "bio", label: "Bio", max: 200, multiline: true, minRows: 3, maxRows: 6 },
];

const isTooLong = ({ max }, value) => value.trim().length > max;

function EditProfileForm({ onSaved, isSaving, setIsSaving }) {
  const { user, updateUser } = useAuth();
  const showToast = useToast();
  const fileInput = useRef(null);
  const [values, setValues] = useState(() => Object.fromEntries(FIELDS.map(({ name }) => [name, user[name] ?? ""])));
  const [chosenFile, setChosenFile] = useState(null); // being cropped
  // What happens to the photo on Save: null = nothing, "remove", or { blob, url } = a new one
  const [photo, setPhoto] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const photoUrl = photo?.url;
  useEffect(() => () => photoUrl && URL.revokeObjectURL(photoUrl), [photoUrl]);

  const hasPhoto = photo ? photo !== "remove" : Boolean(user.avatarUrl);
  const isInvalid = FIELDS.some((field) => isTooLong(field, values[field.name]));

  function chooseFile(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const problem = validateImage(file);
    setError(problem);
    if (!problem) setChosenFile(file);
  }

  function keepCropped(blob) {
    setPhoto({ blob, url: URL.createObjectURL(blob) });
    setChosenFile(null);
  }

  function cropFailed() {
    setChosenFile(null);
    setError("That image could not be opened. Please try another one.");
  }

  async function save(event) {
    event.preventDefault();
    if (isInvalid || isSaving) return;
    setIsSaving(true);
    setError("");
    setProgress(0);
    const form = new FormData();
    for (const { name } of FIELDS) form.append(name, values[name]);
    if (photo === "remove") form.append("removePhoto", "true");
    else if (photo) form.append("image", photo.blob, "photo.jpg");
    try {
      const { data } = await api.patch(`/users/${user._id}`, form, {
        timeout: 180_000,
        onUploadProgress: (sent) => setProgress(Math.round((sent.progress ?? 0) * 100)),
      });
      setIsSaving(false);
      updateUser(data.user);
      showToast("Profile saved");
      onSaved(data.user);
    } catch (err) {
      setIsSaving(false);
      setError(getErrorMessage(err)); // everything typed stays, so it can be saved again
    }
  }

  if (chosenFile) {
    return <PhotoCropper file={chosenFile} onCancel={() => setChosenFile(null)} onDone={keepCropped} onError={cropFailed} />;
  }
  return (
    <Stack component="form" noValidate onSubmit={save} spacing={2} sx={{ p: 2, overflowY: "auto", overscrollBehavior: "contain" }}>
      {error && <Alert severity="error">{error}</Alert>}
      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <UserAvatar userId={user._id} username={user.username} size={72} src={photo === "remove" ? "" : photo?.url} />
        <Box>
          <input ref={fileInput} type="file" accept={IMAGE_ACCEPT} hidden onChange={chooseFile} aria-label="Profile photo" />
          <Button color="secondary" disabled={isSaving} onClick={() => fileInput.current.click()}>
            {hasPhoto ? "Change photo" : "Add photo"}
          </Button>
          {hasPhoto && (
            <Button color="inherit" disabled={isSaving} onClick={() => setPhoto(user.avatarUrl ? "remove" : null)}>
              Remove photo
            </Button>
          )}
        </Box>
      </Stack>
      <Typography variant="body2" color="textSecondary">
        Your username, @{user.username}, can't be changed.
      </Typography>
      {FIELDS.map((field) => {
        const { name, max, ...props } = field;
        const count = values[name].trim().length;
        const tooLong = isTooLong(field, values[name]);
        return (
          <TextField
            key={name}
            {...props}
            name={name}
            value={values[name]}
            disabled={isSaving}
            error={tooLong}
            helperText={tooLong ? `${count} / ${max}. Please shorten it by ${count - max}.` : `${count} / ${max}`}
            onChange={(event) => setValues({ ...values, [name]: event.target.value })}
            slotProps={{ formHelperText: { sx: { textAlign: "right" } } }}
          />
        );
      })}
      <ConnectGoogle onError={setError} />
      {isSaving && (
        <LinearProgress color="secondary" aria-label="Saving" variant={photo?.blob && progress < 100 ? "determinate" : "indeterminate"} value={progress} />
      )}
      <Button type="submit" variant="contained" disabled={isInvalid || isSaving}>Save</Button>
    </Stack>
  );
}

export default function EditProfileSheet({ open, onClose, onSaved }) {
  const { user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  // The server refuses this too. Saying it here first saves people from filling in the form.
  const isDemo = user.email === DEMO.email;
  return (
    <BottomSheet open={open} onClose={() => !isSaving && onClose()} title="Edit profile">
      {isDemo ? (
        <Alert severity="info" sx={{ m: 2 }}>The demo account can't be edited. Create your own account to try this.</Alert>
      ) : (
        <EditProfileForm onSaved={onSaved} isSaving={isSaving} setIsSaving={setIsSaving} />
      )}
    </BottomSheet>
  );
}
