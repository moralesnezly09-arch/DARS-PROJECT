import axios from "axios";

const defaultOrigin =
  typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:5000`
    : "http://localhost:5000";

const envApiUrl = (import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");
const derivedOriginFromUrl = envApiUrl
  ? envApiUrl.replace(/\/api$/i, "")
  : "";

export const API_ORIGIN = (
  import.meta.env.VITE_API_ORIGIN ||
  derivedOriginFromUrl ||
  defaultOrigin
)
  .trim()
  .replace(/\/$/, "");

export const API_BASE_URL = (envApiUrl || `${API_ORIGIN}/api`).replace(
  /\/$/,
  ""
);

export function getAssetUrl(filePath) {
  if (!filePath) return "";
  if (
    filePath.startsWith("http://") ||
    filePath.startsWith("https://") ||
    filePath.startsWith("data:")
  ) {
    return filePath;
  }
  return `${API_ORIGIN}${filePath.startsWith("/") ? "" : "/"}${filePath}`;
}

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
