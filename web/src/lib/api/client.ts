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
  PublicChapter,
  PublicClass,
  PublicQuestion,
  PublicSubject,
  QuestionType,
  SubmitInstantExamInput,
} from "@/lib/api/types";

const DEFAULT_API_TIMEOUT_MS = 10_000;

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
  const baseUrl = configuredUrl || "http://localhost:5000";

  return baseUrl.replace(/\/+$/, "");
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

async function requestApiJson<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    signal?: AbortSignal;
    timeoutMs?: number;
  } = {},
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

  try {
    let response: Response;

    try {
      response = await fetch(`${getApiBaseUrl()}/api/v1${path}`, {
        method: options.method ?? "GET",
        headers: {
          Accept: "application/json",
          ...(options.body !== undefined
            ? { "Content-Type": "application/json" }
            : {}),
        },
        body:
          options.body !== undefined ? JSON.stringify(options.body) : undefined,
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

export async function fetchInstantExamOptions(options: {
  signal?: AbortSignal;
} = {}): Promise<InstantExamOptions> {
  const body = await requestApiJson<{ data: InstantExamOptions }>(
    "/exams/instant/options",
    { signal: options.signal },
  );
  return body.data;
}

export async function createInstantExam(
  input: CreateInstantExamInput,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestApiJson<{ data: InstantExamSession }>(
    "/exams/instant",
    { method: "POST", body: input, signal: options.signal },
  );
  return body.data;
}

export async function fetchInstantExamSession(
  sessionId: string,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestApiJson<{ data: InstantExamSession }>(
    `/exams/instant/${encodeURIComponent(sessionId)}`,
    { signal: options.signal },
  );
  return body.data;
}

export async function submitInstantExam(
  sessionId: string,
  input: SubmitInstantExamInput,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestApiJson<{ data: InstantExamSession }>(
    `/exams/instant/${encodeURIComponent(sessionId)}/submit`,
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
  const body = await requestApiJson<{ data: InstantExamSuggestions }>(
    `/exams/instant/suggestions${buildFilterQuery(params)}`,
    { signal: options.signal },
  );
  return body.data;
}

export async function chatWithShunnoAi(
  messages: AiChatMessage[],
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<AiChatResult> {
  const body = await requestApiJson<{ data: AiChatResult }>("/ai/chat", {
    method: "POST",
    body: { messages },
    signal: options.signal,
    timeoutMs: options.timeoutMs ?? 35_000,
  });
  return body.data;
}
