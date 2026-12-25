import { type NextRequest } from "next/server";
import { isAdminRole } from "@/lib/roles";
import {
  apiErrorJson,
  buildInternalAuthHeaders,
  getInternalApiBaseUrl,
  getInternalToken,
  resolveRequestSession,
} from "@/lib/server/api";

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

async function proxyAdminNoteById(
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
    return apiErrorJson(401, "UNAUTHORIZED", "Authentication is required.");
  }
  if (!isAdminRole(session.user.role)) {
    return apiErrorJson(403, "FORBIDDEN", "Administrator access is required.");
  }
  if (!getInternalToken()) {
    return apiErrorJson(500, "AUTH_NOT_CONFIGURED", "Backend authentication is not configured.");
  }

  const method = request.method.toUpperCase();
  const hasBody = method === "PATCH" || method === "PUT";
  const body = hasBody ? await request.text() : undefined;

  const target = `${getInternalApiBaseUrl()}/api/v1/admin/notes/${id}`;
  try {
    const upstream = await fetch(target, {
      method,
      headers: {
        Accept: "application/json",
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
        ...buildInternalAuthHeaders(session),
      },
      body,
      cache: "no-store",
    });
    const text = await upstream.text();
    return new Response(text, {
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

export const GET = proxyAdminNoteById;
export const PATCH = proxyAdminNoteById;
export const PUT = proxyAdminNoteById;
export const DELETE = proxyAdminNoteById;
