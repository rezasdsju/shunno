import type { NextRequest } from "next/server";
import {
  apiErrorJson,
  buildInternalAuthHeaders,
  getInternalApiBaseUrl,
  resolveRequestSession,
} from "@/lib/server/api";

const ALLOWED_EXAM_PATH =
  /^instant(\/(options|suggestions|[a-f0-9]{24}(\/submit)?))?$/;
const MAX_EXAM_BODY_BYTES = 100_000;

function proxyError(status: number, code: string, message: string, requestId?: string) {
  return Response.json(
    {
      error: {
        code,
        message,
        ...(requestId ? { requestId } : {}),
      },
    },
    {
      status,
      headers: requestId ? { "x-request-id": requestId } : undefined,
    },
  );
}

async function proxyExamRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await context.params;
  const joinedPath = path.join("/");
  const method = request.method.toUpperCase();

  if (
    path.length === 0 ||
    path.length > 3 ||
    !ALLOWED_EXAM_PATH.test(joinedPath)
  ) {
    return proxyError(404, "NOT_FOUND", "The requested exam resource was not found.");
  }

  if (method !== "GET" && method !== "POST") {
    return proxyError(405, "METHOD_NOT_ALLOWED", "This method is not supported.");
  }

  const requestId = request.headers.get("x-request-id") ?? undefined;
  const contentLengthHeader = request.headers.get("content-length");
  const contentLength = contentLengthHeader ? Number(contentLengthHeader) : 0;
  if (Number.isFinite(contentLength) && contentLength > MAX_EXAM_BODY_BYTES) {
    return proxyError(413, "PAYLOAD_TOO_LARGE", "The request payload is too large.", requestId);
  }

  const hasBody = method === "POST";
  const body = hasBody ? await request.text() : undefined;
  if (body && Buffer.byteLength(body, "utf8") > MAX_EXAM_BODY_BYTES) {
    return proxyError(413, "PAYLOAD_TOO_LARGE", "The request payload is too large.", requestId);
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  // Instant exams are public. When a Better Auth session is present the
  // internal service token attributes ownership without ever reaching the
  // browser; anonymous requests proceed without internal credentials.
  const { session } = await resolveRequestSession(request);
  if (session) {
    try {
      Object.assign(headers, buildInternalAuthHeaders(session));
    } catch {
      return proxyError(
        500,
        "AUTH_NOT_CONFIGURED",
        "Backend service authentication is not configured.",
        requestId,
      );
    }
  }

  if (hasBody) {
    headers["Content-Type"] =
      request.headers.get("content-type") ?? "application/json";
  }
  if (requestId) {
    headers["X-Request-Id"] = requestId;
  }

  const targetUrl = `${getInternalApiBaseUrl()}/api/v1/exams/${joinedPath}${request.nextUrl.search}`;

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: "no-store",
    });
    const upstreamBody = await upstream.text();
    const responseHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) {
      responseHeaders.set("Content-Type", contentType);
    }
    const upstreamRequestId = upstream.headers.get("x-request-id");
    if (upstreamRequestId) {
      responseHeaders.set("X-Request-Id", upstreamRequestId);
    }

    return new Response(upstreamBody, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return apiErrorJson(
      502,
      "UPSTREAM_UNAVAILABLE",
      "The SHUNNO exam service is temporarily unavailable.",
      requestId,
    );
  }
}

export const GET = proxyExamRequest;
export const POST = proxyExamRequest;
