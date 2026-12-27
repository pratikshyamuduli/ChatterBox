import { Button, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import CenteredPage from "../components/CenteredPage.jsx";

export default function NotFoundPage() {
  return (
    <CenteredPage>
      <Typography variant="h1">Page not found</Typography>
      <Typography color="text.secondary">This link doesn't lead anywhere.</Typography>
      <Button component={Link} to="/" variant="contained">
        Go home
      </Button>
    </CenteredPage>
  );
}
