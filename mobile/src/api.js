import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Platform } from "react-native";

const ORIGIN_STORAGE_KEY = "dars_api_origin";
const TOKEN_STORAGE_KEY = "dars_token";

function normalizeOriginInput(url) {
  return String(url || "")
    .trim()
    .replace(/\/$/, "")
    .replace(/\/api$/i, "");
}

function getAutoDetectedOrigin() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return normalizeOriginInput(process.env.EXPO_PUBLIC_API_URL);
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost ||
    "";

  if (hostUri) {
    const host = hostUri.split(":")[0];
    if (host) {
      return `http://${host}:5000`;
    }
  }

  return "http://localhost:5000";
}

let currentOrigin = getAutoDetectedOrigin();

export function getCurrentApiOrigin() {
  return currentOrigin;
}

export async function initApiOrigin() {
  try {
    const saved = await AsyncStorage.getItem(ORIGIN_STORAGE_KEY);
    if (saved && saved.trim()) {
      currentOrigin = saved.trim().replace(/\/$/, "");
    } else {
      currentOrigin = getAutoDetectedOrigin();
    }
  } catch {
    currentOrigin = getAutoDetectedOrigin();
  }
  return currentOrigin;
}

export async function setApiOrigin(origin) {
  const cleaned = normalizeOriginInput(origin);
  if (!cleaned) {
    await AsyncStorage.removeItem(ORIGIN_STORAGE_KEY);
    currentOrigin = getAutoDetectedOrigin();
    return currentOrigin;
  }
  await AsyncStorage.setItem(ORIGIN_STORAGE_KEY, cleaned);
  currentOrigin = cleaned;
  return currentOrigin;
}

export function getAssetUrl(filePath) {
  if (!filePath) return "";
  if (
    filePath.startsWith("http://") ||
    filePath.startsWith("https://") ||
    filePath.startsWith("data:")
  ) {
    return filePath;
  }
  return `${currentOrigin}${filePath.startsWith("/") ? "" : "/"}${filePath}`;
}

const api = axios.create({
  timeout: 45000,
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
}

api.interceptors.request.use(async (config) => {
  config.baseURL = `${currentOrigin}/api`;
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const AUTH_EXEMPT_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/resend-otp",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/users/change-password",
];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || "");
    const isExempt = AUTH_EXEMPT_PATHS.some((path) => url.includes(path));

    if (status === 401 && !isExempt && unauthorizedHandler) {
      unauthorizedHandler();
    }

    if (!error?.response && (!error?.message || /network error|timeout/i.test(error.message))) {
      error.message =
        "Cannot connect to the DARS server. Make sure the backend is running and your device is on the same network.";
    }

    return Promise.reject(error);
  }
);

export default api;
