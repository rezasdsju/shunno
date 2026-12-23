import type { NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";
import { getApiRole, isAdminRole } from "@/lib/roles";

export type RequestSession = NonNullable<
  Awaited<ReturnType<Awaited<ReturnType<typeof getAuth>>["api"]["getSession"]>>
>;

export function getInternalApiBaseUrl(): string {
  const baseUrl =
    process.env.API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "http://localhost:5000";
  return baseUrl.replace(/\/+$/, "");
}

export function getInternalToken(): string | undefined {
  const token = process.env.API_INTERNAL_TOKEN?.trim();
  return token || undefined;
}

export async function resolveRequestSession(
  request: NextRequest,
): Promise<{ session: RequestSession | null; unavailable?: boolean }> {
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    return { session };
  } catch {
    return { session: null, unavailable: true };
  }
}

export function buildInternalAuthHeaders(
  session: RequestSession,
): Record<string, string> {
  const token = getInternalToken();
  if (!token) {
    throw new Error("API_INTERNAL_TOKEN is not configured.");
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "X-User-Id": session.user.id,
    "X-User-Role": getApiRole(session.user.role),
  };

  if (session.user.email) {
    headers["X-User-Email"] = session.user.email;
  }

  return headers;
}

export function getRoleBackendPrefix(role?: string | null): "admin" | "student" {
  return isAdminRole(role) ? "admin" : "student";
}

export function apiErrorJson(
  status: number,
  code: string,
  message: string,
  requestId?: string,
  details?: unknown,
): Response {
  return Response.json(
    {
      error: {
        code,
        message,
        ...(requestId ? { requestId } : {}),
        ...(details !== undefined ? { details } : {}),
      },
    },
    {
      status,
      headers: requestId ? { "x-request-id": requestId } : undefined,
    },
  );
}

export async function readUpstreamJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function getUpstreamErrorMessage(payload: unknown): {
  code?: string;
  message?: string;
  requestId?: string;
} {
  if (!payload || typeof payload !== "object") {
    return {};
  }
  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== "object") {
    return {};
  }
  const record = error as Record<string, unknown>;
  return {
    code: typeof record.code === "string" ? record.code : undefined,
    message: typeof record.message === "string" ? record.message : undefined,
    requestId:
      typeof record.requestId === "string" ? record.requestId : undefined,
  };
}
