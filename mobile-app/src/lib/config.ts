import { Platform } from "react-native";

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

const defaultApiUrl = Platform.OS === "android" ? "http://10.0.2.2:5000" : "http://localhost:5000";
const defaultWebUrl = Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000";

export const API_BASE_URL = trimTrailingSlash(process.env.EXPO_PUBLIC_API_URL?.trim() || defaultApiUrl);
export const WEB_BASE_URL = trimTrailingSlash(process.env.EXPO_PUBLIC_WEB_URL?.trim() || defaultWebUrl);
export const GOOGLE_AUTH_ENABLED = process.env.EXPO_PUBLIC_GOOGLE_AUTH_ENABLED === "true";
export const APP_SCHEME = "shunno";
