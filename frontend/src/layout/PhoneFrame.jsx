import { useState } from "react";
import { Box } from "@mui/material";
import { Outlet } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext.jsx";
import { ChatProvider } from "../context/ChatContext.jsx";
import { ToastProvider } from "../context/ToastContext.jsx";
import { useKeyboardHeight } from "../hooks/useKeyboardHeight.js";
import { FrameContext } from "./frameContext.js";
import SidePanel from "./SidePanel.jsx";

const WIDE = "@media (min-width: 768px)";

const pageStyles = {
  height: "var(--visible-height, 100dvh)",
  [WIDE]: { display: "flex", alignItems: "center", justifyContent: "center", gap: 7, px: 3 },
};

const frameStyles = {
  position: "relative",
  // A transformed box becomes the reference for everything "fixed" inside it.
  // That is what keeps sheets and messages inside the phone.
  transform: "translateZ(0)",
  overflow: "clip",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  bgcolor: "background.default",
  [WIDE]: {
    flexShrink: 0,
    width: 390,
    height: "min(844px, 94vh)",
    borderRadius: "36px",
    // A ring drawn outside the box, so the app inside keeps its full 390px.
    boxShadow: (theme) => `0 0 0 8px ${theme.vars.palette.frame.main}`,
  },
};

export default function PhoneFrame() {
  const [frame, setFrame] = useState(null);
  useKeyboardHeight();
  return (
    <Box sx={pageStyles}>
      <SidePanel />
      <Box ref={setFrame} data-testid="frame" sx={frameStyles}>
        <FrameContext value={frame}>
          <ToastProvider>
            <AuthProvider>
              <ChatProvider>
                <Outlet />
              </ChatProvider>
            </AuthProvider>
          </ToastProvider>
        </FrameContext>
      </Box>
    </Box>
  );
}
