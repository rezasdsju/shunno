import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";
import { getApiRole } from "@/lib/roles";
import {
  apiErrorJson,
  buildInternalAuthHeaders,
  getInternalApiBaseUrl,
  resolveRequestSession,
} from "@/lib/server/api";

const MAX_PROFILE_BODY_BYTES = 20_000;

type ProfilePayload = {
  data?: {
    name?: string;
    image?: string | null;
  };
  error?: unknown;
};

async function forwardProfileRequest(
  request: NextRequest,
  method: "GET" | "PUT",
): Promise<Response> {
  const requestId = request.headers.get("x-request-id") ?? undefined;
  const { session, unavailable } = await resolveRequestSession(request);

  if (unavailable) {
    return apiErrorJson(
      500,
      "AUTH_UNAVAILABLE",
      "Authentication is temporarily unavailable.",
      requestId,
    );
  }
  if (!session) {
    return apiErrorJson(401, "UNAUTHORIZED", "Authentication is required.", requestId);
  }

  let headers: Record<string, string>;
  try {
    headers = {
      Accept: "application/json",
      ...buildInternalAuthHeaders(session),
    };
  } catch {
    return apiErrorJson(
      500,
      "AUTH_NOT_CONFIGURED",
      "Backend service authentication is not configured.",
      requestId,
    );
  }

  let body: string | undefined;
  if (method === "PUT") {
    const contentLengthHeader = request.headers.get("content-length");
    const contentLength = contentLengthHeader ? Number(contentLengthHeader) : 0;
    if (Number.isFinite(contentLength) && contentLength > MAX_PROFILE_BODY_BYTES) {
      return apiErrorJson(413, "PAYLOAD_TOO_LARGE", "The request payload is too large.", requestId);
    }
    body = await request.text();
    if (Buffer.byteLength(body, "utf8") > MAX_PROFILE_BODY_BYTES) {
      return apiErrorJson(413, "PAYLOAD_TOO_LARGE", "The request payload is too large.", requestId);
    }
    headers["Content-Type"] = "application/json";
  }
  if (requestId) {
    headers["X-Request-Id"] = requestId;
  }

  const role = getApiRole(session.user.role);
  const targetUrl = `${getInternalApiBaseUrl()}/api/v1/${role}/profile`;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: "no-store",
    });
  } catch {
    return apiErrorJson(
      502,
      "UPSTREAM_UNAVAILABLE",
      "The SHUNNO profile service is temporarily unavailable.",
      requestId,
    );
  }

  const upstreamBody = await upstream.text();

  if (method !== "PUT" || !upstream.ok) {
    return new Response(upstreamBody, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        ...(upstream.headers.get("x-request-id")
          ? { "X-Request-Id": upstream.headers.get("x-request-id") as string }
          : {}),
      },
    });
  }

  // Keep the Better Auth user record in sync so the shared header/user menu
  // reflects the updated display name and avatar immediately.
  let setCookies: string[] = [];
  try {
    const parsed = JSON.parse(upstreamBody) as ProfilePayload;
    const profile = parsed.data;
    if (profile?.name) {
      const auth = await getAuth();
      const updated = (await auth.api.updateUser({
        headers: request.headers,
        body: {
          name: profile.name,
          ...(profile.image !== undefined ? { image: profile.image } : {}),
        },
        returnHeaders: true,
      } as never)) as unknown as { headers?: Headers };
      const maybeGetSetCookie = updated?.headers?.getSetCookie;
      if (updated?.headers && typeof maybeGetSetCookie === "function") {
        setCookies = updated.headers.getSetCookie();
      }
    }
  } catch {
    // The profile record is already persisted. A transient Better Auth sync
    // failure should not discard the successful profile update.
    setCookies = [];
  }

  const response = new NextResponse(upstreamBody, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
      ...(upstream.headers.get("x-request-id")
        ? { "X-Request-Id": upstream.headers.get("x-request-id") as string }
        : {}),
    },
  });
  for (const cookie of setCookies) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}

export async function GET(request: NextRequest): Promise<Response> {
  return forwardProfileRequest(request, "GET");
}

export async function PUT(request: NextRequest): Promise<Response> {
  return forwardProfileRequest(request, "PUT");
}
