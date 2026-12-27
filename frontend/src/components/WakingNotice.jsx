import { useEffect, useState } from "react";
import { Typography } from "@mui/material";

const SLOW_AFTER_MS = 4000;

// Show this next to anything that is loading. It stays hidden unless the wait gets long.
export default function WakingNotice() {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Typography role="status" variant="body2" color="textSecondary" sx={{ textAlign: "center", py: isSlow ? 1 : 0 }}>
      {isSlow && "Waking the server, this can take a minute"}
    </Typography>
  );
}
