import type {
  AiChatMessage,
  AiChatResult,
  ApiErrorDetail,
  ApiErrorEnvelope,
  CreateInstantExamInput,
  Difficulty,
  InstantExamOptions,
  InstantExamSession,
  InstantExamSuggestions,
  PaginatedResponse,
  PracticeAnswerReview,
  PracticeOptions,
  PracticeQuestionPage,
  ProfileUpdateInput,
  ProfileView,
  PublicChapter,
  PublicClass,
  PublicQuestion,
  PublicSubject,
  QuestionType,
  SubmitInstantExamInput,
} from "@/lib/api/types";

import { isLocalHostname, isLocalUrl } from "@/lib/site";

const DEFAULT_API_TIMEOUT_MS = 10_000;
const LOCAL_API_URL = "http://localhost:5000";
const PRODUCTION_API_URL = "https://shunno-api.vercel.app";

export class ApiError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly requestId?: string;
  readonly details?: ApiErrorDetail[];

  constructor(
    code: string,
    message: string,
    options: {
      status?: number;
      requestId?: string;
      details?: ApiErrorDetail[];
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = options.status;
    this.requestId = options.requestId;
    this.details = options.details;
  }
}

export function getApiBaseUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  // In a deployed browser or installed PWA on a non-localhost origin, never
  // send API requests to localhost even if a stale/missing env was baked in.
  if (typeof window !== "undefined") {
    const runningLocally = isLocalHostname(window.location.hostname);
    if (!runningLocally && (!configuredUrl || isLocalUrl(configuredUrl))) {
      return PRODUCTION_API_URL;
    }
    return (configuredUrl || LOCAL_API_URL).replace(/\/+$/, "");
  }

  const isVercel = Boolean(process.env.VERCEL || process.env.VERCEL_URL);
  if (configuredUrl && !(isVercel && isLocalUrl(configuredUrl))) {
    return configuredUrl.replace(/\/+$/, "");
  }

  const fallback =
    process.env.NODE_ENV === "production" ? PRODUCTION_API_URL : LOCAL_API_URL;
  return fallback.replace(/\/+$/, "");
}

export type PublicQuestionListParams = {
  page?: number;
  limit?: number;
  q?: string;
  difficulty?: Difficulty;
  type?: QuestionType;
  classId?: string;
  subjectId?: string;
  chapterId?: string;
};

function buildQueryString(params: PublicQuestionListParams): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") {
      continue;
    }
    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

async function readErrorEnvelope(
  response: Response,
): Promise<ApiErrorEnvelope["error"] | undefined> {
  try {
    const body = (await response.json()) as Partial<ApiErrorEnvelope>;
    return body.error;
  } catch {
    return undefined;
  }
}

export async function fetchPublicQuestions(
  params: PublicQuestionListParams = {},
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<PaginatedResponse<PublicQuestion>> {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_API_TIMEOUT_MS;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const handleExternalAbort = () => controller.abort();

  if (options.signal?.aborted) {
    controller.abort();
  } else {
    options.signal?.addEventListener("abort", handleExternalAbort, {
      once: true,
    });
  }

  const url = `${getApiBaseUrl()}/api/v1/questions${buildQueryString(params)}`;

  try {
    let response: Response;

    try {
      response = await fetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal,
      });
    } catch (error) {
      if (options.signal?.aborted) {
        throw error;
      }

      if (controller.signal.aborted) {
        throw new ApiError(
          "REQUEST_TIMEOUT",
          "The question service took too long to respond.",
        );
      }

      throw new ApiError(
        "NETWORK_ERROR",
        "The question service could not be reached.",
      );
    }

    if (!response.ok) {
      const envelope = await readErrorEnvelope(response);

      throw new ApiError(
        envelope?.code ?? "HTTP_ERROR",
        envelope?.message ??
          `The question service responded with status ${response.status}.`,
        {
          status: response.status,
          requestId: envelope?.requestId,
          details: envelope?.details,
        },
      );
    }

    return (await response.json()) as PaginatedResponse<PublicQuestion>;
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener("abort", handleExternalAbort);
  }
}

type RequestJsonOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
  timeoutMs?: number;
  credentials?: RequestCredentials;
};

async function requestJson<T>(
  url: string,
  options: RequestJsonOptions = {},
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? DEFAULT_API_TIMEOUT_MS,
  );
  const handleExternalAbort = () => controller.abort();

  if (options.signal?.aborted) {
    controller.abort();
  } else {
    options.signal?.addEventListener("abort", handleExternalAbort, {
      once: true,
    });
  }

  const hasJsonBody = options.formData === undefined && options.body !== undefined;

  try {
    let response: Response;

    try {
      response = await fetch(url, {
        method: options.method ?? "GET",
        headers: {
          Accept: "application/json",
          ...(hasJsonBody ? { "Content-Type": "application/json" } : {}),
        },
        body: options.formData
          ? options.formData
          : hasJsonBody
            ? JSON.stringify(options.body)
            : undefined,
        cache: "no-store",
        credentials: options.credentials,
        signal: controller.signal,
      });
    } catch (error) {
      if (options.signal?.aborted) {
        throw error;
      }
      if (controller.signal.aborted) {
        throw new ApiError(
          "REQUEST_TIMEOUT",
          "The SHUNNO service took too long to respond.",
        );
      }
      throw new ApiError(
        "NETWORK_ERROR",
        "The SHUNNO service could not be reached.",
      );
    }

    if (!response.ok) {
      const envelope = await readErrorEnvelope(response);
      throw new ApiError(
        envelope?.code ?? "HTTP_ERROR",
        envelope?.message ??
          `The SHUNNO service responded with status ${response.status}.`,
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
    options.signal?.removeEventListener("abort", handleExternalAbort);
  }
}

function requestApiJson<T>(
  path: string,
  options: Omit<RequestJsonOptions, "credentials"> = {},
): Promise<T> {
  return requestJson<T>(`${getApiBaseUrl()}/api/v1${path}`, options);
}

function requestSameOriginJson<T>(
  path: string,
  options: Omit<RequestJsonOptions, "credentials"> = {},
): Promise<T> {
  return requestJson<T>(path, { ...options, credentials: "same-origin" });
}

export async function fetchInstantExamOptions(options: {
  signal?: AbortSignal;
} = {}): Promise<InstantExamOptions> {
  const body = await requestSameOriginJson<{ data: InstantExamOptions }>(
    "/api/exams/instant/options",
    { signal: options.signal },
  );
  return body.data;
}

export async function createInstantExam(
  input: CreateInstantExamInput,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestSameOriginJson<{ data: InstantExamSession }>(
    "/api/exams/instant",
    { method: "POST", body: input, signal: options.signal },
  );
  return body.data;
}

export async function fetchInstantExamSession(
  sessionId: string,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestSameOriginJson<{ data: InstantExamSession }>(
    `/api/exams/instant/${encodeURIComponent(sessionId)}`,
    { signal: options.signal },
  );
  return body.data;
}

export async function submitInstantExam(
  sessionId: string,
  input: SubmitInstantExamInput,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestSameOriginJson<{ data: InstantExamSession }>(
    `/api/exams/instant/${encodeURIComponent(sessionId)}/submit`,
    { method: "POST", body: input, signal: options.signal },
  );
  return body.data;
}

function buildFilterQuery(
  params: Record<string, string | number | undefined>,
): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") {
      continue;
    }
    searchParams.set(key, String(value));
  }
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export async function fetchPublicClasses(
  params: { page?: number; limit?: number; q?: string } = {},
  options: { signal?: AbortSignal } = {},
): Promise<PaginatedResponse<PublicClass>> {
  return requestApiJson<PaginatedResponse<PublicClass>>(
    `/classes${buildFilterQuery(params)}`,
    { signal: options.signal },
  );
}

export async function fetchPublicSubjects(
  params: {
    page?: number;
    limit?: number;
    classId?: string;
    q?: string;
  } = {},
  options: { signal?: AbortSignal } = {},
): Promise<PaginatedResponse<PublicSubject>> {
  return requestApiJson<PaginatedResponse<PublicSubject>>(
    `/subjects${buildFilterQuery(params)}`,
    { signal: options.signal },
  );
}

export async function fetchPublicChapters(
  params: {
    page?: number;
    limit?: number;
    classId?: string;
    subjectId?: string;
    q?: string;
  } = {},
  options: { signal?: AbortSignal } = {},
): Promise<PaginatedResponse<PublicChapter>> {
  return requestApiJson<PaginatedResponse<PublicChapter>>(
    `/chapters${buildFilterQuery(params)}`,
    { signal: options.signal },
  );
}

export async function fetchPracticeOptions(
  options: { signal?: AbortSignal } = {},
): Promise<PracticeOptions> {
  const body = await requestApiJson<{ data: PracticeOptions }>(
    "/practice/options",
    { signal: options.signal },
  );
  return body.data;
}

export async function fetchPracticeQuestions(
  params: {
    subjectId?: string;
    chapterId?: string;
    classId?: string;
    limit?: number;
    exclude?: string;
  },
  options: { signal?: AbortSignal } = {},
): Promise<PracticeQuestionPage> {
  const body = await requestApiJson<{
    data: PublicQuestion[];
    meta: PracticeQuestionPage["meta"];
  }>(`/practice/questions${buildFilterQuery(params)}`, {
    signal: options.signal,
  });
  return { questions: body.data, meta: body.meta };
}

export async function submitPracticeAnswer(
  questionId: string,
  selectedIndexes: number[],
  options: { signal?: AbortSignal } = {},
): Promise<PracticeAnswerReview> {
  const body = await requestApiJson<{ data: PracticeAnswerReview }>(
    `/practice/questions/${encodeURIComponent(questionId)}/answer`,
    {
      method: "POST",
      body: { selectedIndexes },
      signal: options.signal,
    },
  );
  return body.data;
}

export async function fetchInstantExamSuggestions(
  params: { classId?: string; limit?: number } = {},
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSuggestions> {
  const body = await requestSameOriginJson<{ data: InstantExamSuggestions }>(
    `/api/exams/instant/suggestions${buildFilterQuery(params)}`,
    { signal: options.signal },
  );
  return body.data;
}

export async function chatWithShunnoAi(
  messages: AiChatMessage[],
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<AiChatResult> {
  const body = await requestSameOriginJson<{ data: AiChatResult }>(
    "/api/ai/chat",
    {
      method: "POST",
      body: { messages },
      signal: options.signal,
      timeoutMs: options.timeoutMs ?? 35_000,
    },
  );
  return body.data;
}

export async function fetchProfile(
  options: { signal?: AbortSignal } = {},
): Promise<ProfileView> {
  const body = await requestSameOriginJson<{ data: ProfileView }>(
    "/api/profile",
    { signal: options.signal },
  );
  return body.data;
}

export async function saveProfile(
  input: ProfileUpdateInput,
  options: { signal?: AbortSignal } = {},
): Promise<ProfileView> {
  const body = await requestSameOriginJson<{ data: ProfileView }>(
    "/api/profile",
    { method: "PUT", body: input, signal: options.signal },
  );
  return body.data;
}

export async function uploadProfileImage(
  file: File,
  options: { signal?: AbortSignal } = {},
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const body = await requestSameOriginJson<{ data?: { url?: string } }>(
    "/api/profile/image",
    {
      method: "POST",
      formData,
      signal: options.signal,
      timeoutMs: 30_000,
    },
  );
  const url = body.data?.url;
  if (!url) {
    throw new ApiError(
      "INVALID_RESPONSE",
      "The image upload did not return a usable image URL.",
    );
  }
  return url;
}
