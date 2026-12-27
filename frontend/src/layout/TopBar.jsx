import { Box, Button, IconButton, Stack, Typography } from "@mui/material";
import BackIcon from "@mui/icons-material/ArrowBackRounded";
import { Link, useLocation } from "react-router-dom";
import { APP_NAME } from "../config.js";
import { useAuth } from "../context/AuthContext.jsx";
import ThemeButton from "./ThemeButton.jsx";

export default function TopBar({ showBack = false }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  return (
    <Stack
      component="header"
      direction="row"
      spacing={1}
      sx={{
        flexShrink: 0,
        alignItems: "center",
        minHeight: 56,
        px: 1.5,
        pt: "env(safe-area-inset-top)",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      {showBack && (
        <IconButton component={Link} to="/" color="inherit" aria-label="Back to feed">
          <BackIcon />
        </IconButton>
      )}
      <Box component="img" src="/logo.svg" alt="" sx={{ width: 32, height: 32 }} />
      <Typography sx={{ flex: 1, fontWeight: 800, fontSize: "1.125rem" }}>{APP_NAME}</Typography>
      {!user && !isAuthPage && (
        <Button component={Link} to="/login" state={{ from: pathname }} color="secondary">
          Log in
        </Button>
      )}
      <ThemeButton />
    </Stack>
  );
}
