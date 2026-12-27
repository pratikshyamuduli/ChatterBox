import { Stack } from "@mui/material";

export default function CenteredPage({ children }) {
  return (
    <Stack
      component="main"
      spacing={2}
      sx={{ minHeight: "100dvh", p: 3, alignItems: "center", justifyContent: "center", textAlign: "center" }}
    >
      {children}
    </Stack>
  );
}
