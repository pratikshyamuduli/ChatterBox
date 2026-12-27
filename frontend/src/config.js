// The one place to change the app's name and description.
export const APP_NAME = "ChatterBox";
export const APP_TAGLINE = "Share a thought or a photo, and chat with friends.";

// A public account so visitors can try the app without signing up. backend/seed/seed.js creates it.
export const DEMO = { email: "demo@example.com", password: "demo1234" };

// Empty when Google sign-in is not set up, which hides its button.
// (vite.config.js also reads this file, and there import.meta.env does not exist.)
export const GOOGLE_CLIENT_ID = import.meta.env?.VITE_GOOGLE_CLIENT_ID || "";
