import { IconButton } from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import DarkIcon from "@mui/icons-material/DarkModeOutlined";
import LightIcon from "@mui/icons-material/LightModeOutlined";

// Material UI saves the choice in localStorage. Until someone chooses, it follows the device.
export default function ThemeButton() {
  const { mode, systemMode, setMode } = useColorScheme();
  const isDark = (mode === "system" ? systemMode : mode) === "dark";
  return (
    <IconButton
      color="inherit"
      aria-label={isDark ? "Use light mode" : "Use dark mode"}
      onClick={() => setMode(isDark ? "light" : "dark")}
    >
      {isDark ? <LightIcon /> : <DarkIcon />}
    </IconButton>
  );
}
