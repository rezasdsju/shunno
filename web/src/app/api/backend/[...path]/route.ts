import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";
import { getApiRole, isAdminRole } from "@/lib/roles";

const ALLOWED_BACKEND_PATH = /^(admin|student)\/[a-z0-9-]+(\/[a-f0-9]{24})?$/;
const MAX_DASHBOARD_BODY_BYTES = 600_000;

function isAllowedPath(path: string[]): boolean {
  if (path.length < 2 || path.length > 3) {
    return false;
  }
  if (path.length === 3 && !/^[a-f0-9]{24}$/.test(path[2] ?? "")) {
    return false;
  }
  return ALLOWED_BACKEND_PATH.test(path.join("/"));
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  requestId?: string,
) {
  return NextResponse.json(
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

async function proxyBackendRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const joinedPath = path.join("/");

  if (!isAllowedPath(path)) {
    return errorResponse(404, "NOT_FOUND", "The requested resource was not found.");
  }

  let session;
  try {
    const auth = await getAuth();
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    return errorResponse(
      500,
      "AUTH_UNAVAILABLE",
      "Authentication is temporarily unavailable.",
    );
  }

  if (!session) {
    return errorResponse(401, "UNAUTHORIZED", "Authentication is required.");
  }

  const isAdminRoute = path[0] === "admin";
  const userIsAdmin = isAdminRole(session.user.role);

  if (isAdminRoute !== userIsAdmin) {
    return errorResponse(
      403,
      "FORBIDDEN",
      "You do not have access to this dashboard.",
    );
  }

  const internalToken = process.env.API_INTERNAL_TOKEN?.trim();

  if (!internalToken) {
    return errorResponse(
      500,
      "AUTH_NOT_CONFIGURED",
      "Backend service authentication is not configured.",
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_DASHBOARD_BODY_BYTES) {
    return errorResponse(
      413,
      "PAYLOAD_TOO_LARGE",
      "The request payload is too large.",
    );
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const body = hasBody ? await request.text() : undefined;

  if (body && Buffer.byteLength(body, "utf8") > MAX_DASHBOARD_BODY_BYTES) {
    return errorResponse(
      413,
      "PAYLOAD_TOO_LARGE",
      "The request payload is too large.",
    );
  }

  const apiBaseUrl = (
    process.env.API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "http://localhost:5000"
  ).replace(/\/+$/, "");
  const targetUrl = `${apiBaseUrl}/api/v1/${joinedPath}${request.nextUrl.search}`;
  const requestId = request.headers.get("x-request-id") ?? undefined;
  const forwardHeaders = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${internalToken}`,
    "X-User-Id": session.user.id,
    "X-User-Role": getApiRole(session.user.role),
  });

  if (session.user.email) {
    forwardHeaders.set("X-User-Email", session.user.email);
  }
  if (hasBody) {
    forwardHeaders.set(
      "Content-Type",
      request.headers.get("content-type") ?? "application/json",
    );
  }
  if (requestId) {
    forwardHeaders.set("X-Request-Id", requestId);
  }

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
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

    return new NextResponse(upstreamBody, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return errorResponse(
      502,
      "UPSTREAM_UNAVAILABLE",
      "The SHUNNO service is temporarily unavailable.",
      requestId,
    );
  }
}

export const GET = proxyBackendRequest;
export const POST = proxyBackendRequest;
export const PUT = proxyBackendRequest;
export const PATCH = proxyBackendRequest;
export const DELETE = proxyBackendRequest;
