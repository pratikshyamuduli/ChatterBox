import axios from "axios";

export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || "").replace(/\/+$/, ""),
  timeout: 90_000, // Render's free plan can take about a minute to wake up
});
