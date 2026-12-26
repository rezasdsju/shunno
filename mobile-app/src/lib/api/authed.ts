import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { authClient } from "@/lib/auth-client";
import { WEB_BASE_URL } from "@/lib/config";
import { ApiError, requestJson, type HttpOptions } from "@/lib/api/http";
import type {
  AdminOverview,
  AdminSearchResult,
  CreateInstantExamInput,
  DashboardNotification,
  InstantExamOptions,
  InstantExamSession,
  NotificationListResult,
  ProfileUpdateInput,
  ProfileView,
  StudentExamStats,
  StudentSearchResult,
  SubmitInstantExamInput,
  UserRole,
} from "@/lib/api/types";
import type {
  NoteItem,
  NotesListResponse,
  NotesOptions,
} from "@/lib/api/notes-types";

async function authHeaders(): Promise<Record<string, string>> {
  const cookie = await authClient.getCookie();
  return cookie ? { Cookie: cookie } : {};
}

async function webJson<T>(path: string, options: HttpOptions = {}): Promise<T> {
  const cookieHeaders = await authHeaders();
  return requestJson<T>(`${WEB_BASE_URL}${path}`, {
    ...options,
    headers: { ...cookieHeaders, ...options.headers },
  });
}

async function backendJson<T>(
  role: UserRole,
  path: string,
  options: HttpOptions = {},
): Promise<T> {
  return webJson<T>(`/api/backend/${role}/${path}`, options);
}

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

export async function fetchProfile(): Promise<ProfileView> {
  const body = await webJson<{ data: ProfileView }>("/api/profile");
  return body.data;
}

export async function saveProfile(input: ProfileUpdateInput): Promise<ProfileView> {
  const body = await webJson<{ data: ProfileView }>("/api/profile", {
    method: "PUT",
    body: input,
  });
  return body.data;
}

export async function uploadProfileImage(
  uri: string,
  fileName: string,
  mimeType: string,
): Promise<string> {
  const formData = new FormData();
  formData.append("file", {
    uri,
    name: fileName,
    type: mimeType,
  } as unknown as Blob);
  const body = await webJson<{ data?: { url?: string } }>("/api/profile/image", {
    method: "POST",
    formData,
    timeoutMs: 30_000,
  });
  const url = body.data?.url;
  if (!url) {
    throw new ApiError("INVALID_RESPONSE", "The image upload did not return a usable image URL.");
  }
  return url;
}

export async function fetchNotes(params: {
  page?: number;
  limit?: number;
  q?: string;
  classId?: string;
  subjectId?: string;
  chapterId?: string;
} = {}): Promise<NotesListResponse> {
  return webJson<NotesListResponse>(`/api/notes${buildQuery(params)}`);
}

export async function fetchNotesOptions(): Promise<NotesOptions> {
  const body = await webJson<{ data: NotesOptions }>("/api/notes/options");
  return body.data;
}

export async function fetchNote(noteId: string): Promise<NoteItem> {
  const body = await webJson<{ data: NoteItem }>(`/api/notes/${encodeURIComponent(noteId)}`);
  return body.data;
}

function sanitizeFileName(value: string): string {
  const cleaned = value.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "");
  const base = cleaned || "shunno-note";
  return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
}

export async function downloadNotePdf(note: NoteItem, title: string): Promise<string> {
  const cacheRoot = FileSystem.cacheDirectory;
  if (!cacheRoot) {
    throw new ApiError("FILE_SYSTEM_UNAVAILABLE", "This device cannot store downloads right now.");
  }
  const directory = `${cacheRoot}notes/`;
  const dirInfo = await FileSystem.getInfoAsync(directory);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  }
  const targetUri = `${directory}${sanitizeFileName(note.fileName || `${note.id}.pdf`)}`;
  const cookie = await authClient.getCookie();
  const result = await FileSystem.downloadAsync(
    `${WEB_BASE_URL}/api/notes/${encodeURIComponent(note.id)}/file?download=1`,
    targetUri,
    { headers: cookie ? { Cookie: cookie } : {} },
  );
  if (result.status !== 200) {
    throw new ApiError("DOWNLOAD_FAILED", `The PDF could not be downloaded (HTTP ${result.status}).`, {
      status: result.status,
    });
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(result.uri, {
      mimeType: "application/pdf",
      dialogTitle: title,
      UTI: "com.adobe.pdf",
    });
  }
  return result.uri;
}

export async function fetchStudentExamStats(): Promise<StudentExamStats> {
  const body = await backendJson<{ data: StudentExamStats }>("student", "stats");
  return body.data;
}

export async function fetchOwnedExamOptions(): Promise<InstantExamOptions> {
  const body = await backendJson<{ data: InstantExamOptions }>("student", "exams");
  return body.data;
}

export async function createOwnedExam(input: CreateInstantExamInput): Promise<InstantExamSession> {
  const body = await backendJson<{ data: InstantExamSession }>("student", "exams", {
    method: "POST",
    body: input,
  });
  return body.data;
}

export async function fetchOwnedExamSession(sessionId: string): Promise<InstantExamSession> {
  const body = await backendJson<{ data: InstantExamSession }>(
    "student",
    `exams/${encodeURIComponent(sessionId)}`,
  );
  return body.data;
}

export async function submitOwnedExam(
  sessionId: string,
  input: SubmitInstantExamInput,
): Promise<InstantExamSession> {
  const body = await backendJson<{ data: InstantExamSession }>(
    "student",
    `exams/${encodeURIComponent(sessionId)}`,
    { method: "PUT", body: input },
  );
  return body.data;
}

export async function fetchNotifications(
  role: UserRole,
  filter: "all" | "unread" = "all",
): Promise<NotificationListResult> {
  return backendJson<NotificationListResult>(
    role,
    `notifications${filter === "unread" ? "?filter=unread" : ""}`,
  );
}

export async function markAllNotificationsRead(role: UserRole): Promise<{ modifiedCount: number }> {
  const body = await backendJson<{ data: { modifiedCount: number } }>(role, "notifications", {
    method: "PUT",
    body: { action: "mark-all-read" },
  });
  return body.data;
}

export async function markNotificationRead(
  role: UserRole,
  id: string,
): Promise<DashboardNotification> {
  const body = await backendJson<{ data: DashboardNotification }>(
    role,
    `notifications/${encodeURIComponent(id)}`,
    { method: "PATCH" },
  );
  return body.data;
}

export async function deleteNotification(
  role: UserRole,
  id: string,
): Promise<{ id: string; deleted: true }> {
  const body = await backendJson<{ data: { id: string; deleted: true } }>(
    role,
    `notifications/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return body.data;
}

export async function searchDashboard(
  role: UserRole,
  query: string,
): Promise<AdminSearchResult | StudentSearchResult> {
  return backendJson<AdminSearchResult | StudentSearchResult>(
    role,
    `search${buildQuery({ q: query })}`,
  );
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const body = await backendJson<{ data: AdminOverview }>("admin", "overview");
  return body.data;
}
