import type {
  AiChatMessage,
  AiChatResult,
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
import { requestJson } from "@/lib/api/http";
import { API_BASE_URL } from "@/lib/config";

function buildQuery(params: Record<string, string | number | undefined>): string {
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

function publicUrl(path: string): string {
  return `${API_BASE_URL}/api/v1${path}`;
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

export function fetchPublicQuestions(
  params: PublicQuestionListParams = {},
  options: { signal?: AbortSignal } = {},
): Promise<PaginatedResponse<PublicQuestion>> {
  return requestJson<PaginatedResponse<PublicQuestion>>(
    publicUrl(`/questions${buildQuery({ ...params })}`),
    { signal: options.signal },
  );
}

export function fetchPublicClasses(
  params: { page?: number; limit?: number; q?: string } = {},
  options: { signal?: AbortSignal } = {},
): Promise<PaginatedResponse<PublicClass>> {
  return requestJson<PaginatedResponse<PublicClass>>(
    publicUrl(`/classes${buildQuery({ ...params })}`),
    { signal: options.signal },
  );
}

export function fetchPublicSubjects(
  params: { page?: number; limit?: number; classId?: string; q?: string } = {},
  options: { signal?: AbortSignal } = {},
): Promise<PaginatedResponse<PublicSubject>> {
  return requestJson<PaginatedResponse<PublicSubject>>(
    publicUrl(`/subjects${buildQuery({ ...params })}`),
    { signal: options.signal },
  );
}

export function fetchPublicChapters(
  params: { page?: number; limit?: number; classId?: string; subjectId?: string; q?: string } = {},
  options: { signal?: AbortSignal } = {},
): Promise<PaginatedResponse<PublicChapter>> {
  return requestJson<PaginatedResponse<PublicChapter>>(
    publicUrl(`/chapters${buildQuery({ ...params })}`),
    { signal: options.signal },
  );
}

export async function fetchPracticeOptions(
  options: { signal?: AbortSignal } = {},
): Promise<PracticeOptions> {
  const body = await requestJson<{ data: PracticeOptions }>(publicUrl("/practice/options"), {
    signal: options.signal,
  });
  return body.data;
}

export async function fetchPracticeQuestions(
  params: { subjectId?: string; chapterId?: string; classId?: string; limit?: number; exclude?: string },
  options: { signal?: AbortSignal } = {},
): Promise<PracticeQuestionPage> {
  const body = await requestJson<{ data: PublicQuestion[]; meta: PracticeQuestionPage["meta"] }>(
    publicUrl(`/practice/questions${buildQuery(params)}`),
    { signal: options.signal },
  );
  return { questions: body.data, meta: body.meta };
}

export async function submitPracticeAnswer(
  questionId: string,
  selectedIndexes: number[],
  options: { signal?: AbortSignal } = {},
): Promise<PracticeAnswerReview> {
  const body = await requestJson<{ data: PracticeAnswerReview }>(
    publicUrl(`/practice/questions/${encodeURIComponent(questionId)}/answer`),
    { method: "POST", body: { selectedIndexes }, signal: options.signal },
  );
  return body.data;
}

export async function fetchInstantExamSuggestions(
  params: { classId?: string; limit?: number } = {},
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSuggestions> {
  const body = await requestJson<{ data: InstantExamSuggestions }>(
    publicUrl(`/exams/instant/suggestions${buildQuery(params)}`),
    { signal: options.signal },
  );
  return body.data;
}

export async function fetchInstantExamOptions(
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamOptions> {
  const body = await requestJson<{ data: InstantExamOptions }>(publicUrl("/exams/instant/options"), {
    signal: options.signal,
  });
  return body.data;
}

export async function createInstantExam(
  input: CreateInstantExamInput,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestJson<{ data: InstantExamSession }>(publicUrl("/exams/instant"), {
    method: "POST",
    body: input,
    signal: options.signal,
  });
  return body.data;
}

export async function fetchInstantExamSession(
  sessionId: string,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestJson<{ data: InstantExamSession }>(
    publicUrl(`/exams/instant/${encodeURIComponent(sessionId)}`),
    { signal: options.signal },
  );
  return body.data;
}

export async function submitInstantExam(
  sessionId: string,
  input: SubmitInstantExamInput,
  options: { signal?: AbortSignal } = {},
): Promise<InstantExamSession> {
  const body = await requestJson<{ data: InstantExamSession }>(
    publicUrl(`/exams/instant/${encodeURIComponent(sessionId)}/submit`),
    { method: "POST", body: input, signal: options.signal },
  );
  return body.data;
}

export async function chatWithShunnoAi(
  messages: AiChatMessage[],
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<AiChatResult> {
  const body = await requestJson<{ data: AiChatResult }>(publicUrl("/ai/chat"), {
    method: "POST",
    body: { messages },
    signal: options.signal,
    timeoutMs: options.timeoutMs ?? 35_000,
  });
  return body.data;
}
