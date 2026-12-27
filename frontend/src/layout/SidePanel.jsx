import { Box, Button, Card, Stack, Typography } from "@mui/material";
import DownloadIcon from "@mui/icons-material/DownloadRounded";
import GitHubIcon from "@mui/icons-material/GitHub";
import { APP_NAME, APP_TAGLINE, DEMO } from "../config.js";

const APK_URL = import.meta.env.VITE_APK_URL;
const GITHUB_URL = import.meta.env.VITE_GITHUB_URL;

// Only shown next to the phone frame on wide screens.
export default function SidePanel() {
  return (
    <Stack
      component="aside"
      spacing={2}
      sx={{ width: 280, alignItems: "flex-start", display: "none", "@media (min-width: 768px)": { display: "flex" } }}
    >
      <Box component="img" src="/logo.svg" alt="" sx={{ width: 72, height: 72 }} />
      <Typography variant="h1" component="p">{APP_NAME}</Typography>
      <Typography color="textSecondary">{APP_TAGLINE}</Typography>
      <Card sx={{ p: 2, width: "100%" }}>
        <Typography sx={{ fontWeight: 700 }}>Try the demo account</Typography>
        <Typography variant="body2">Email: {DEMO.email}</Typography>
        <Typography variant="body2">Password: {DEMO.password}</Typography>
      </Card>
      {APK_URL && (
        <Button variant="contained" href={APK_URL} startIcon={<DownloadIcon />}>
          Download APK
        </Button>
      )}
      {GITHUB_URL && (
        <Button color="secondary" href={GITHUB_URL} target="_blank" rel="noopener" startIcon={<GitHubIcon />}>
          View on GitHub
        </Button>
      )}
    </Stack>
  );
}
