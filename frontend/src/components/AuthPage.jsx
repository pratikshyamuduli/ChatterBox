import { useCallback, useState } from "react";
import { Divider } from "@mui/material";
import { getErrorMessage } from "../api/client.js";
import { GOOGLE_CLIENT_ID } from "../config.js";
import { useAuth } from "../context/AuthContext.jsx";
import { validateUsername } from "../utils/validate.js";
import AuthForm from "./AuthForm.jsx";
import GoogleButton from "./google/GoogleButton.jsx";

const USERNAME_FIELDS = [
  { name: "username", label: "Username", type: "text", autoComplete: "username", validate: validateUsername },
];

// The login or signup form, plus "Continue with Google".
// Someone new from Google picks a username before the account is made.
export default function AuthPage(formProps) {
  const { loginWithGoogle } = useAuth();
  const [credential, setCredential] = useState(null); // Google's token, while a username is being chosen
  const [googleError, setGoogleError] = useState("");

  const handleGoogle = useCallback(
    async (token) => {
      setGoogleError("");
      try {
        const { needsUsername } = await loginWithGoogle({ credential: token });
        if (needsUsername) setCredential(token);
      } catch (error) {
        setGoogleError(getErrorMessage(error));
      }
    },
    [loginWithGoogle]
  );

  if (credential) {
    return (
      <AuthForm
        key="username"
        title="Choose a username"
        fields={USERNAME_FIELDS}
        submitLabel="Create account"
        onSubmit={({ username }) => loginWithGoogle({ credential, username })}
        onCancel={() => setCredential(null)}
      />
    );
  }
  return (
    <AuthForm key="main" {...formProps} notice={googleError}>
      {GOOGLE_CLIENT_ID && (
        <>
          <Divider sx={{ py: 0.5, color: "text.secondary" }}>or</Divider>
          <GoogleButton onCredential={handleGoogle} />
        </>
      )}
    </AuthForm>
  );
}
