import { useState } from "react";
import { Alert, Box, Button, IconButton, InputAdornment, Link, Stack, TextField, Typography } from "@mui/material";
import HideIcon from "@mui/icons-material/VisibilityOffOutlined";
import ShowIcon from "@mui/icons-material/VisibilityOutlined";
import { Link as RouterLink, Navigate, useLocation } from "react-router-dom";
import { getErrorMessage } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import TopBar from "../layout/TopBar.jsx";
import WakingNotice from "./WakingNotice.jsx";

function Field({ field, value, error, onChange, onBlur }) {
  const [isVisible, setIsVisible] = useState(false);
  const isPassword = field.type === "password";
  const toggle = isPassword && (
    <InputAdornment position="end">
      <IconButton edge="end" aria-label={isVisible ? "Hide password" : "Show password"} onClick={() => setIsVisible(!isVisible)}>
        {isVisible ? <HideIcon /> : <ShowIcon />}
      </IconButton>
    </InputAdornment>
  );
  return (
    <TextField
      name={field.name}
      label={field.label}
      type={isPassword && isVisible ? "text" : field.type}
      autoComplete={field.autoComplete}
      value={value}
      error={Boolean(error)}
      helperText={error || " "} // the space keeps the form from jumping when an error appears
      onChange={onChange}
      onBlur={onBlur}
      slotProps={{ input: { endAdornment: toggle }, htmlInput: { autoCapitalize: "none", spellCheck: false } }}
    />
  );
}

// Shared by login and signup. Each field brings its own `validate` function that returns an error or "".
// Optional: `demo` fills in the demo account, `notice` is an error from outside the form,
// `children` go below the buttons, and `onCancel` replaces the "switch" link.
export default function AuthForm({ title, fields, submitLabel, onSubmit, demo, notice, onCancel, children, switchText, switchLabel, switchTo }) {
  const { user } = useAuth();
  const { state } = useLocation();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(({ name }) => [name, ""])));
  const [touched, setTouched] = useState({}); // don't show an error before someone has used the field
  const [serverError, setServerError] = useState("");
  const [isSending, setIsSending] = useState(false);

  // After a successful login `user` is set, and we go back to where the guest came from.
  if (user) return <Navigate to={state?.from ?? "/"} replace />;

  async function submit(event) {
    event.preventDefault();
    setTouched(Object.fromEntries(fields.map(({ name }) => [name, true])));
    if (isSending || fields.some(({ name, validate }) => validate(values[name]))) return;
    setIsSending(true);
    setServerError("");
    try {
      await onSubmit(values);
    } catch (error) {
      setServerError(getErrorMessage(error));
      setIsSending(false);
    }
  }

  return (
    <>
      <TopBar showBack />
      <Box component="main" sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", p: 3 }}>
        <Stack component="form" noValidate onSubmit={submit} spacing={1} sx={{ width: "100%", maxWidth: 400, m: "auto" }}>
          <Stack spacing={1.5} sx={{ alignItems: "center", pb: 2 }}>
            <Box component="img" src="/logo.svg" alt="" sx={{ width: 72, height: 72 }} />
            <Typography variant="h1" sx={{ textAlign: "center" }}>{title}</Typography>
          </Stack>
          {(serverError || notice) && <Alert severity="error" sx={{ mb: "12px !important" }}>{serverError || notice}</Alert>}
          {fields.map((field) => (
            <Field
              key={field.name}
              field={field}
              value={values[field.name]}
              error={touched[field.name] ? field.validate(values[field.name]) : ""}
              onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
              // Leaving an empty field is not a mistake yet
              onBlur={() => values[field.name] && setTouched({ ...touched, [field.name]: true })}
            />
          ))}
          <Button type="submit" variant="contained" size="large" loading={isSending}>{submitLabel}</Button>
          {demo && (
            <Button color="secondary" disabled={isSending} onClick={() => setValues(demo)}>Use demo account</Button>
          )}
          {isSending && <WakingNotice />}
          {children}
          {onCancel && <Button color="secondary" disabled={isSending} onClick={onCancel}>Cancel</Button>}
          {switchTo && (
            <Typography sx={{ textAlign: "center", pt: 1 }}>
              {switchText}{" "}
              <Link component={RouterLink} to={switchTo} state={state} replace sx={{ fontWeight: 700, display: "inline-block", py: 1.25 }}>
                {switchLabel}
              </Link>
            </Typography>
          )}
        </Stack>
      </Box>
    </>
  );
}
