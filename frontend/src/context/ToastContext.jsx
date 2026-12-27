import { createContext, useCallback, useContext, useState } from "react";
import { Snackbar } from "@mui/material";

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

// Lives inside the phone frame, so messages never appear outside it.
export function ToastProvider({ children }) {
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);

  const showToast = useCallback((text) => {
    setMessage(text);
    setOpen(true);
  }, []);

  return (
    <ToastContext value={showToast}>
      {children}
      <Snackbar
        open={open}
        message={message}
        autoHideDuration={4000}
        onClose={(event, reason) => reason !== "clickaway" && setOpen(false)}
        sx={{ bottom: { xs: 88, sm: 88 } }}
      />
    </ToastContext>
  );
}
