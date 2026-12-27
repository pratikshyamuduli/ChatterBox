import axios from "axios";
import { mergeAvatars } from "./avatars.js";

export const SERVER_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const api = axios.create({
  baseURL: `${SERVER_URL}/api`,
  timeout: 90_000, // Render's free plan can take about a minute to wake up
});

// AuthContext keeps these two up to date, so this file doesn't need to know about React.
const auth = { token: null, onExpired: () => {} };
export const setAuthToken = (token) => (auth.token = token);
export const getAuthToken = () => auth.token;
export const expireSession = () => auth.onExpired(); // used when the live connection is refused
export const setExpiredHandler = (handler) => (auth.onExpired = handler);

// Before every request: attach the token if there is one.
api.interceptors.request.use((config) => {
  if (auth.token) config.headers.Authorization = `Bearer ${auth.token}`;
  return config;
});

// After every answer: remember the profile photos that came with it.
const keepAvatars = (response) => {
  mergeAvatars(response.data?.avatars);
  return response;
};

// After every failed request: a 401 for the token we are still using means it is no longer valid.
// (A wrong password is also a 401, but that request had no token.)
api.interceptors.response.use(keepAvatars, (error) => {
  const sentToken = error.config?.headers?.Authorization;
  if (error.response?.status === 401 && sentToken && sentToken === `Bearer ${auth.token}`) auth.onExpired();
  return Promise.reject(error);
});

export function getErrorMessage(error) {
  if (!error.response) return "Can't reach the server. Check your connection and try again.";
  return error.response.data?.message || "Something went wrong. Please try again.";
}
