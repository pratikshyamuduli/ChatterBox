import { useEffect, useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import { GOOGLE_CLIENT_ID } from "../../config.js";

let loading = null;
// Google's script keeps one callback for the whole page, so it calls whichever button is on screen now.
let currentHandler = () => {};

// Loads Google's official script once, and only when a page really shows the button.
function loadGoogle() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: ({ credential }) => currentHandler(credential),
      });
      resolve(window.google.accounts.id);
    };
    script.onerror = () => {
      loading = null; // the next visit may try again
      script.remove();
      reject(new Error("Google could not be loaded"));
    };
    document.head.append(script);
  });
  return loading;
}

// Google draws this button itself. That is required for the official look.
export default function GoogleButton({ onCredential }) {
  const boxRef = useRef(null);
  const [hasFailed, setHasFailed] = useState(false);
  const { mode, systemMode } = useColorScheme();
  const isDark = (mode === "system" ? systemMode : mode) === "dark";

  useEffect(() => {
    currentHandler = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let isGone = false;
    loadGoogle()
      .then((google) => {
        if (isGone || !boxRef.current) return;
        boxRef.current.replaceChildren(); // a new theme needs a new button
        google.renderButton(boxRef.current, {
          theme: isDark ? "filled_black" : "outline",
          size: "large",
          text: "continue_with",
          width: Math.min(400, boxRef.current.clientWidth),
        });
      })
      .catch(() => !isGone && setHasFailed(true));
    return () => {
      isGone = true;
    };
  }, [isDark]);

  if (hasFailed) {
    return <Typography variant="body2" color="textSecondary" sx={{ textAlign: "center" }}>Google sign-in couldn't load.</Typography>;
  }
  // colorScheme: without it, browsers put a white box behind Google's button in dark mode.
  return <Box ref={boxRef} data-testid="google-button" sx={{ width: "100%", minHeight: 44, display: "flex", justifyContent: "center", colorScheme: "light" }} />;
}
