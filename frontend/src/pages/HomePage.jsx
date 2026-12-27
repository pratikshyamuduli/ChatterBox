import { Box, Typography } from "@mui/material";
import CenteredPage from "../components/CenteredPage.jsx";
import HealthStatus from "../components/HealthStatus.jsx";
import { APP_NAME, APP_TAGLINE } from "../config.js";

export default function HomePage() {
  return (
    <CenteredPage>
      {/* alt is empty because the name is written right below the logo */}
      <Box component="img" src="/logo.svg" alt="" sx={{ width: 96, height: 96 }} />
      <Typography variant="h1">{APP_NAME}</Typography>
      <Typography color="text.secondary">{APP_TAGLINE}</Typography>
      <HealthStatus />
    </CenteredPage>
  );
}
