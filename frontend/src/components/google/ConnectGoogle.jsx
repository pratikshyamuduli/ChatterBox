import { useCallback } from "react";
import { Box, Typography } from "@mui/material";
import { api, getErrorMessage } from "../../api/client.js";
import { GOOGLE_CLIENT_ID } from "../../config.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import GoogleButton from "./GoogleButton.jsx";

// For people who already have an account: adds Google as a second way to log in.
export default function ConnectGoogle({ onError }) {
  const { user, updateUser } = useAuth();
  const showToast = useToast();

  const connect = useCallback(
    async (credential) => {
      onError("");
      try {
        const { data } = await api.post("/auth/google/connect", { credential });
        updateUser(data.user);
        showToast("Google connected");
      } catch (error) {
        onError(getErrorMessage(error));
      }
    },
    [onError, updateUser, showToast]
  );

  if (!GOOGLE_CLIENT_ID) return null;
  return (
    <Box>
      <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{user.hasGoogle ? "Google is connected" : "Connect Google"}</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: user.hasGoogle ? 0 : 1 }}>
        {user.hasGoogle ? "You can log in with your Google account." : "Log in faster next time, without your password."}
      </Typography>
      {!user.hasGoogle && <GoogleButton onCredential={connect} />}
    </Box>
  );
}
