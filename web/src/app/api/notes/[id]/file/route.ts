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
    return apiErrorJson(401, "UNAUTHORIZED", "Please sign in to access this PDF.");
  }
  if (!getInternalToken()) {
    return apiErrorJson(500, "AUTH_NOT_CONFIGURED", "Backend authentication is not configured.");
  }

  const isDownload =
    request.nextUrl.searchParams.get("download") === "1" ||
    request.nextUrl.searchParams.get("download") === "true";
  const target = `${getInternalApiBaseUrl()}/api/v1/notes/${id}/file${isDownload ? "?download=1" : ""}`;

  try {
    const upstream = await fetch(target, {
      method: "GET",
      headers: {
        Accept: "application/pdf, application/json",
        ...buildInternalAuthHeaders(session),
      },
      cache: "no-store",
    });

    if (!upstream.ok) {
      const errorBody = await upstream.text();
      return new Response(errorBody, {
        status: upstream.status,
        headers: {
          "Content-Type": upstream.headers.get("content-type") ?? "application/json",
          "Cache-Control": "private, no-store",
        },
      });
    }

    const headers = new Headers({
      "Content-Type": "application/pdf",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    });
    const disposition = upstream.headers.get("content-disposition");
    if (disposition) {
      headers.set("Content-Disposition", disposition);
    }
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) {
      headers.set("Content-Length", contentLength);
    }

    return new Response(upstream.body, {
      status: 200,
      headers,
    });
  } catch {
    return apiErrorJson(502, "UPSTREAM_UNAVAILABLE", "The PDF could not be retrieved right now.");
  }
}
