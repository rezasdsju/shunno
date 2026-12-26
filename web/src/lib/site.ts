const LOCAL_SITE_URL = "http://localhost:3000";
const PRODUCTION_SITE_URL = "https://shunno-uv.vercel.app";

export function isLocalHostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]" ||
    normalized.endsWith(".local")
  );
}

export function isLocalUrl(rawUrl: string): boolean {
  try {
    return isLocalHostname(new URL(rawUrl).hostname);
  } catch {
    return false;
  }
}

export function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelUrl = process.env.VERCEL_URL?.trim();
  const isVercel = Boolean(vercelUrl || process.env.VERCEL);

  let rawUrl: string;
  if (configuredUrl && !(isVercel && isLocalUrl(configuredUrl))) {
    rawUrl = configuredUrl;
  } else if (vercelUrl) {
    rawUrl = `https://${vercelUrl}`;
  } else if (process.env.NODE_ENV === "production") {
    rawUrl = PRODUCTION_SITE_URL;
  } else {
    rawUrl = LOCAL_SITE_URL;
  }

  return rawUrl.replace(/\/+$/, "");
}
