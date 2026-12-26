import type { ApiErrorDetail, ApiErrorEnvelope } from "@/lib/api/types";

const DEFAULT_TIMEOUT_MS = 12_000;

export class ApiError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly requestId?: string;
  readonly details?: ApiErrorDetail[];

  constructor(
    code: string,
    message: string,
    options: { status?: number; requestId?: string; details?: ApiErrorDetail[] } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = options.status;
    this.requestId = options.requestId;
    this.details = options.details;
  }
}

export type HttpOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  formData?: FormData;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
};

async function parseErrorEnvelope(response: Response): Promise<ApiErrorEnvelope["error"] | undefined> {
  try {
    const body = (await response.json()) as Partial<ApiErrorEnvelope>;
    return body.error;
  } catch {
    return undefined;
  }
}

export function toApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export async function requestJson<T>(url: string, options: HttpOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const externalSignal = options.signal;
  const handleExternalAbort = () => controller.abort();

  if (externalSignal?.aborted) {
    controller.abort();
  } else {
    externalSignal?.addEventListener("abort", handleExternalAbort);
  }

  const hasJsonBody = options.formData === undefined && options.body !== undefined;
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };
  if (hasJsonBody && !headers["Content-Type"] && !headers["content-type"]) {
    headers["Content-Type"] = "application/json";
  }

  try {
    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method ?? "GET",
        headers,
        body: options.formData
          ? options.formData
          : hasJsonBody
            ? JSON.stringify(options.body)
            : undefined,
        signal: controller.signal,
      });
    } catch (error) {
      if (externalSignal?.aborted) {
        throw error;
      }
      if (controller.signal.aborted) {
        throw new ApiError("REQUEST_TIMEOUT", "The request took too long to respond. Please try again.");
      }
      throw new ApiError("NETWORK_ERROR", "The SHUNNO service could not be reached. Check your connection.");
    }

    if (!response.ok) {
      const envelope = await parseErrorEnvelope(response);
      throw new ApiError(
        envelope?.code ?? "HTTP_ERROR",
        envelope?.message ?? `The SHUNNO service responded with status ${response.status}.`,
        {
          status: response.status,
          requestId: envelope?.requestId,
          details: envelope?.details,
        },
      );
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", handleExternalAbort);
  }
}
