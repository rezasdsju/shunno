const FALLBACK_SITE_URL = "http://localhost:3000";

export function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelUrl = process.env.VERCEL_URL?.trim();
  const rawUrl =
    configuredUrl || (vercelUrl ? `https://${vercelUrl}` : FALLBACK_SITE_URL);

  return rawUrl.replace(/\/+$/, "");
}
