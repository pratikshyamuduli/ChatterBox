import { createTheme } from "@mui/material/styles";

const INK = "#241C0C";
const YELLOW = "#FFC21A";

// primary   = yellow buttons and the active tab, always with dark text
// secondary = links and small highlights (amber in light mode, because yellow on white is unreadable)
// like      = the heart
const light = {
  background: { default: "#FFFCF2", paper: "#FFFFFF" },
  text: { primary: INK, secondary: "#6B5F47" },
  divider: "#EDE4CC",
  primary: { main: YELLOW, contrastText: INK },
  secondary: { main: "#B45309", contrastText: "#FFFFFF" },
  like: { main: "#E5484D" },
};

const dark = {
  background: { default: "#171309", paper: "#241C0C" },
  text: { primary: "#FFF7E0", secondary: "#C9BC9A" },
  divider: "#3D3119",
  primary: { main: YELLOW, contrastText: INK },
  secondary: { main: YELLOW, contrastText: INK },
  like: { main: "#FF6369" },
};

export const theme = createTheme({
  // MUI turns both palettes into CSS variables and follows the device setting by default.
  cssVariables: { colorSchemeSelector: "data" },
  colorSchemes: { light: { palette: light }, dark: { palette: dark } },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Plus Jakarta Sans Variable", system-ui, sans-serif',
    h1: { fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.02em" },
    h2: { fontSize: "1.25rem", fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 700 },
  },
  components: {
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: { root: { borderRadius: 16 } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } }, // no dark-mode gradient overlay
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 44 } }, // comfortable touch target
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
    MuiLink: { defaultProps: { color: "secondary" } },
  },
});
