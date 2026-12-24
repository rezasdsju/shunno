import type { NextRequest } from "next/server";
import { apiErrorJson, getInternalApiBaseUrl } from "@/lib/server/api";

const MAX_CHAT_BODY_BYTES = 120_000;

export async function POST(request: NextRequest): Promise<Response> {
  const contentLengthHeader = request.headers.get("content-length");
  const contentLength = contentLengthHeader ? Number(contentLengthHeader) : 0;
  if (Number.isFinite(contentLength) && contentLength > MAX_CHAT_BODY_BYTES) {
    return apiErrorJson(413, "PAYLOAD_TOO_LARGE", "The request payload is too large.");
  }

  const body = await request.text();
  if (Buffer.byteLength(body, "utf8") > MAX_CHAT_BODY_BYTES) {
    return apiErrorJson(413, "PAYLOAD_TOO_LARGE", "The request payload is too large.");
  }

  const requestId = request.headers.get("x-request-id") ?? undefined;
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const forwardedFor =
    request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip");
  if (forwardedFor) {
    headers["X-Forwarded-For"] = forwardedFor;
  }
  if (requestId) {
    headers["X-Request-Id"] = requestId;
  }

  try {
    const upstream = await fetch(`${getInternalApiBaseUrl()}/api/v1/ai/chat`, {
      method: "POST",
      headers,
      body,
      cache: "no-store",
    });
    const upstreamBody = await upstream.text();
    const responseHeaders = new Headers({
      "Content-Type":
        upstream.headers.get("content-type") ?? "application/json",
    });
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
      "SHUNNO AI is temporarily unavailable.",
      requestId,
    );
  }
}
