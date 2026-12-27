import { Button, Card, CircularProgress, Stack, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorIcon from "@mui/icons-material/ErrorOutlined";
import WarningIcon from "@mui/icons-material/WarningAmberOutlined";
import { useHealth } from "../hooks/useHealth.js";

const spinner = <CircularProgress size={22} color="secondary" aria-hidden />;

const VIEWS = {
  checking: { icon: spinner, text: "Checking the server" },
  waking: { icon: spinner, text: "Waking the server, this can take a minute" },
  ok: { icon: <CheckCircleIcon color="success" />, text: "Server and database are working" },
  "no-database": {
    icon: <WarningIcon color="secondary" />,
    text: "Server is working, but the database is not connected",
    canRetry: true,
  },
  error: { icon: <ErrorIcon color="error" />, text: "Can't reach the server", canRetry: true },
};

export default function HealthStatus() {
  const { status, retry } = useHealth();
  const { icon, text, canRetry } = VIEWS[status];

  return (
    <Card sx={{ p: 2, width: "100%", maxWidth: 360 }}>
      <Stack direction="row" spacing={1.5} role="status" sx={{ alignItems: "center" }}>
        {icon}
        <Typography sx={{ flex: 1, textAlign: "left" }}>{text}</Typography>
      </Stack>
      {canRetry && (
        <Button variant="contained" fullWidth onClick={retry} sx={{ mt: 2 }}>
          Try again
        </Button>
      )}
    </Card>
  );
}
