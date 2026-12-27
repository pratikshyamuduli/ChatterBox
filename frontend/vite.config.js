import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { APP_NAME, APP_TAGLINE } from "./src/config.js";

const manifest = JSON.stringify({
  name: APP_NAME,
  short_name: APP_NAME,
  description: APP_TAGLINE,
  start_url: "/",
  display: "standalone",
  background_color: "#FFFCF2",
  theme_color: "#FFFCF2",
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
});

// HTML and the web app manifest cannot import JavaScript, so this small plugin
// copies the app name into them. That keeps src/config.js the only place to edit it.
const appIdentity = {
  name: "app-identity",
  transformIndexHtml: (html) =>
    html.replaceAll("%APP_NAME%", APP_NAME).replaceAll("%APP_TAGLINE%", APP_TAGLINE),
  configureServer(server) {
    server.middlewares.use("/manifest.webmanifest", (req, res) => {
      res.setHeader("Content-Type", "application/manifest+json");
      res.end(manifest);
    });
  },
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "manifest.webmanifest", source: manifest });
  },
};

export default defineConfig({
  plugins: [react(), appIdentity],
  server: { port: 5173, strictPort: true }, // the backend only allows this port
});
