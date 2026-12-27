import { createTheme } from "@mui/material/styles";

const INK = "#241C0C";
const YELLOW = "#FFC21A";

// primary   = yellow buttons and the active tab, always with dark text
// secondary = links and small highlights (amber in light mode, because yellow on white is unreadable)
// like      = the heart
// frame     = the phone outline on wide screens
// online    = the small dot on an avatar
const light = {
  background: { default: "#FFFCF2", paper: "#FFFFFF" },
  text: { primary: INK, secondary: "#6B5F47" },
  divider: "#EDE4CC",
  primary: { main: YELLOW, contrastText: INK },
  secondary: { main: "#B45309", contrastText: "#FFFFFF" },
  like: { main: "#E5484D" },
  frame: { main: INK },
  online: { main: "#2E9E5B" },
};

const dark = {
  background: { default: "#171309", paper: "#241C0C" },
  text: { primary: "#FFF7E0", secondary: "#C9BC9A" },
  divider: "#3D3119",
  primary: { main: YELLOW, contrastText: INK },
  secondary: { main: YELLOW, contrastText: INK },
  like: { main: "#FF6369" },
  frame: { main: "#3D3119" },
  online: { main: "#4CC57F" },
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
    MuiCssBaseline: {
      styleOverrides: {
        // Motion respects "reduce motion" by itself. This does the same for Material UI.
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": {
            animationDuration: "0.01ms !important",
            animationIterationCount: "1 !important",
            transitionDuration: "0.01ms !important",
          },
        },
      },
    },
    MuiTextField: { defaultProps: { color: "secondary", fullWidth: true } }, // yellow labels are unreadable on white
    MuiChip: { styleOverrides: { root: { height: 44, borderRadius: 22, fontWeight: 600 } } },
    MuiSnackbarContent: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.text.primary,
          color: theme.vars.palette.background.default,
          borderRadius: 12,
          boxShadow: "none",
        }),
      },
    },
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
