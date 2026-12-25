import { type NextRequest } from "next/server";
import {
  apiErrorJson,
  buildInternalAuthHeaders,
  getInternalApiBaseUrl,
  getInternalToken,
  resolveRequestSession,
} from "@/lib/server/api";

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  if (!OBJECT_ID_RE.test(id)) {
    return apiErrorJson(404, "NOT_FOUND", "Note not found.");
  }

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

  const target = `${getInternalApiBaseUrl()}/api/v1/notes/${id}`;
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
