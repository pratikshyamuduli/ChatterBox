// The same rules as the backend, so mistakes show up before anything is sent.
export const validateUsername = (value) =>
  /^[A-Za-z0-9_]{3,20}$/.test(value.trim()) ? "" : "Use 3 to 20 letters, numbers or underscores";

export const validateEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? "" : "Enter a valid email address";

export const validateNewPassword = (value) => (value.length >= 8 ? "" : "Use at least 8 characters");

export const validatePassword = (value) => (value ? "" : "Enter your password");

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const IMAGE_ACCEPT = IMAGE_TYPES.join(",");

export function validateImage(file) {
  if (!IMAGE_TYPES.includes(file.type)) return "Only JPG, PNG, WebP and GIF images are allowed";
  if (file.size > 5 * 1024 * 1024) return "Images can be up to 5 MB";
  return "";
}
