import type {
  AdminAcademics,
  AdminOverview,
  AdminQuestion,
  AdminQuestionInput,
  AdminSearchResult,
  ApiErrorDetail,
  CreateInstantExamInput,
  DashboardNotification,
  InstantExamOptions,
  InstantExamSession,
  NotificationListResult,
  PaginatedResponse,
  ProfileUpdateInput,
  ProfileView,
  StudentExamStats,
  StudentSearchResult,
  SubmitInstantExamInput,
} from "@/lib/api/types";
import {
  fetchProfile as fetchProfileRequest,
  saveProfile as saveProfileRequest,
  uploadProfileImage,
} from "@/lib/api/client";

export { uploadProfileImage };

export type DashboardRole = "admin" | "student";

export type WorkspaceSnapshot = {
  state: Record<string, unknown> | null;
  updatedAt: string | null;
};

export type WorkspaceSaveResult = {
  updatedAt: string;
};

type ApiErrorEnvelope = {
  error?: {
    code?: string;
    message?: string;
    details?: ApiErrorDetail[];
  };
};

export class DashboardApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly details?: ApiErrorDetail[];

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      details?: ApiErrorDetail[];
    } = {},
  ) {
    super(message);
    this.name = "DashboardApiError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
  }
}

async function parseError(response: Response): Promise<DashboardApiError> {
  try {
    const body = (await response.json()) as ApiErrorEnvelope;
    return new DashboardApiError(
      body.error?.message ?? "The request could not be completed.",
      {
        status: response.status,
        code: body.error?.code,
        details: body.error?.details,
      },
    );
  } catch {
    return new DashboardApiError("The request could not be completed.", {
      status: response.status,
    });
  }
}

async function requestBackend<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`/api/backend/${path}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new DashboardApiError(
      "The service could not be reached. Check your connection and try again.",
      { code: "NETWORK_ERROR" },
    );
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  return (await response.json()) as T;
}

async function fetchWorkspace(role: DashboardRole): Promise<WorkspaceSnapshot> {
  const body = await requestBackend<{ data: WorkspaceSnapshot }>(
    `${role}/dashboard`,
  );
  return body.data;
}

async function saveWorkspace(
  role: DashboardRole,
  state: unknown,
): Promise<WorkspaceSaveResult> {
  const body = await requestBackend<{ data: WorkspaceSaveResult }>(
    `${role}/dashboard`,
    {
      method: "PUT",
      body: JSON.stringify({ state }),
    },
  );
  return body.data;
}

export const fetchAdminDashboard = () => fetchWorkspace("admin");
export const saveAdminDashboard = (state: unknown) =>
  saveWorkspace("admin", state);
export const fetchStudentDashboard = () => fetchWorkspace("student");
export const saveStudentDashboard = (state: unknown) =>
  saveWorkspace("student", state);

export async function fetchProfile(): Promise<ProfileView> {
  return fetchProfileRequest();
}

export async function saveProfile(
  input: ProfileUpdateInput,
): Promise<ProfileView> {
  return saveProfileRequest(input);
}

export async function fetchStudentExamStats(): Promise<StudentExamStats> {
  const body = await requestBackend<{ data: StudentExamStats }>(
    "student/stats",
  );
  return body.data;
}

export async function fetchOwnedExamOptions(): Promise<InstantExamOptions> {
  const body = await requestBackend<{ data: InstantExamOptions }>(
    "student/exams",
  );
  return body.data;
}

export async function createOwnedExam(
  input: CreateInstantExamInput,
): Promise<InstantExamSession> {
  const body = await requestBackend<{ data: InstantExamSession }>(
    "student/exams",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return body.data;
}

export async function fetchOwnedExamSession(
  sessionId: string,
): Promise<InstantExamSession> {
  const body = await requestBackend<{ data: InstantExamSession }>(
    `student/exams/${encodeURIComponent(sessionId)}`,
  );
  return body.data;
}

export async function submitOwnedExam(
  sessionId: string,
  input: SubmitInstantExamInput,
): Promise<InstantExamSession> {
  const body = await requestBackend<{ data: InstantExamSession }>(
    `student/exams/${encodeURIComponent(sessionId)}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    },
  );
  return body.data;
}

export type AdminQuestionQuery = {
  page?: number;
  limit?: number;
  q?: string;
  classId?: string;
  subjectId?: string;
  chapterId?: string;
  status?: string;
  type?: string;
  difficulty?: string;
};

function toQueryString(params: Record<string, string | number | undefined>) {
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

export async function fetchAdminQuestions(
  params: AdminQuestionQuery = {},
): Promise<PaginatedResponse<AdminQuestion>> {
  return requestBackend<PaginatedResponse<AdminQuestion>>(
    `admin/questions${toQueryString(params)}`,
  );
}

export async function fetchAdminQuestion(id: string): Promise<AdminQuestion> {
  const body = await requestBackend<{ data: AdminQuestion }>(
    `admin/questions/${encodeURIComponent(id)}`,
  );
  return body.data;
}

export async function createAdminQuestion(
  input: AdminQuestionInput,
): Promise<AdminQuestion> {
  const body = await requestBackend<{ data: AdminQuestion }>(
    "admin/questions",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
  return body.data;
}

export async function updateAdminQuestion(
  id: string,
  input: AdminQuestionInput,
): Promise<AdminQuestion> {
  const body = await requestBackend<{ data: AdminQuestion }>(
    `admin/questions/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    },
  );
  return body.data;
}

export async function deleteAdminQuestion(
  id: string,
): Promise<{ id: string; deleted: true }> {
  const body = await requestBackend<{
    data: { id: string; deleted: true };
  }>(`admin/questions/${encodeURIComponent(id)}`, { method: "DELETE" });
  return body.data;
}

export async function fetchAdminAcademics(): Promise<AdminAcademics> {
  const body = await requestBackend<{ data: AdminAcademics }>(
    "admin/academics",
  );
  return body.data;
}

export async function createAdminAcademicSubject(
  classId: string,
  name: string,
): Promise<AdminAcademics["subjects"][number]> {
  const body = await requestBackend<{
    data: AdminAcademics["subjects"][number];
  }>("admin/academics", {
    method: "POST",
    body: JSON.stringify({ kind: "subject", classId, name }),
  });
  return body.data;
}

export async function createAdminAcademicChapter(
  subjectId: string,
  name: string,
): Promise<AdminAcademics["chapters"][number]> {
  const body = await requestBackend<{
    data: AdminAcademics["chapters"][number];
  }>("admin/academics", {
    method: "POST",
    body: JSON.stringify({ kind: "chapter", subjectId, name }),
  });
  return body.data;
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const body = await requestBackend<{ data: AdminOverview }>(
    "admin/overview",
  );
  return body.data;
}

export async function fetchDashboardNotifications(
  role: DashboardRole,
  filter: "all" | "unread" = "all",
): Promise<NotificationListResult> {
  return requestBackend<NotificationListResult>(
    `${role}/notifications${filter === "unread" ? "?filter=unread" : ""}`,
  );
}

export async function markAllDashboardNotificationsRead(
  role: DashboardRole,
): Promise<{ modifiedCount: number }> {
  const body = await requestBackend<{ data: { modifiedCount: number } }>(
    `${role}/notifications`,
    {
      method: "PUT",
      body: JSON.stringify({ action: "mark-all-read" }),
    },
  );
  return body.data;
}

export async function markDashboardNotificationRead(
  role: DashboardRole,
  id: string,
): Promise<DashboardNotification> {
  const body = await requestBackend<{ data: DashboardNotification }>(
    `${role}/notifications/${encodeURIComponent(id)}`,
    { method: "PATCH" },
  );
  return body.data;
}

export async function deleteDashboardNotification(
  role: DashboardRole,
  id: string,
): Promise<{ id: string; deleted: true }> {
  const body = await requestBackend<{ data: { id: string; deleted: true } }>(
    `${role}/notifications/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return body.data;
}

export async function searchAdminDashboard(
  query: string,
): Promise<AdminSearchResult> {
  return requestBackend<AdminSearchResult>(
    `admin/search${toQueryString({ q: query })}`,
  );
}

export async function searchStudentDashboard(
  query: string,
): Promise<StudentSearchResult> {
  return requestBackend<StudentSearchResult>(
    `student/search${toQueryString({ q: query })}`,
  );
}
