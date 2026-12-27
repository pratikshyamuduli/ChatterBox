import { Box, Button, Stack, Typography } from "@mui/material";

// One friendly block for empty lists, errors and "coming next" screens.
export default function Message({ title, text, actionLabel, onAction, titleComponent = "h2" }) {
  return (
    <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", py: 5, px: 2 }}>
      <Box component="img" src="/cube.svg" alt="" sx={{ width: 64, height: 64 }} />
      <Typography variant="h2" component={titleComponent}>{title}</Typography>
      {text && <Typography color="textSecondary">{text}</Typography>}
      {actionLabel && (
        <Button variant="contained" onClick={onAction} sx={{ mt: "16px !important" }}>
          {actionLabel}
        </Button>
      )}
    </Stack>
  );
}
