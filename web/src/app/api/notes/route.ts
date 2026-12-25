import { type NextRequest } from "next/server";
import {
  apiErrorJson,
  buildInternalAuthHeaders,
  getInternalApiBaseUrl,
  getInternalToken,
  resolveRequestSession,
} from "@/lib/server/api";

export async function GET(request: NextRequest): Promise<Response> {
  const { session, unavailable } = await resolveRequestSession(request);
  if (unavailable) {
    return apiErrorJson(500, "AUTH_UNAVAILABLE", "Authentication is temporarily unavailable.");
  }
  if (!session) {
    return apiErrorJson(401, "UNAUTHORIZED", "Please sign in to view notes.");
  }
  if (!getInternalToken()) {
    return apiErrorJson(500, "AUTH_NOT_CONFIGURED", "Backend authentication is not configured.");
  }

  const target = `${getInternalApiBaseUrl()}/api/v1/notes${request.nextUrl.search}`;
  try {
    const upstream = await fetch(target, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...buildInternalAuthHeaders(session),
      },
      cache: "no-store",
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return apiErrorJson(502, "UPSTREAM_UNAVAILABLE", "The Notes service is temporarily unavailable.");
  }
}
