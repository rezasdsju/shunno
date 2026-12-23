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
  };
};

export class DashboardApiError extends Error {
  readonly status?: number;
  readonly code?: string;

  constructor(
    message: string,
    options: { status?: number; code?: string } = {},
  ) {
    super(message);
    this.name = "DashboardApiError";
    this.status = options.status;
    this.code = options.code;
  }
}

async function parseError(response: Response): Promise<DashboardApiError> {
  try {
    const body = (await response.json()) as ApiErrorEnvelope;
    return new DashboardApiError(
      body.error?.message ?? "The request could not be completed.",
      { status: response.status, code: body.error?.code },
    );
  } catch {
    return new DashboardApiError("The request could not be completed.", {
      status: response.status,
    });
  }
}

async function requestWorkspace<T>(
  role: DashboardRole,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`/api/backend/${role}/dashboard`, {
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
      "The dashboard service could not be reached. Check your connection and try again.",
      { code: "NETWORK_ERROR" },
    );
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  return (await response.json()) as T;
}

async function fetchWorkspace(
  role: DashboardRole,
): Promise<WorkspaceSnapshot> {
  const body = await requestWorkspace<{ data: WorkspaceSnapshot }>(role);
  return body.data;
}

async function saveWorkspace(
  role: DashboardRole,
  state: unknown,
): Promise<WorkspaceSaveResult> {
  const body = await requestWorkspace<{ data: WorkspaceSaveResult }>(role, {
    method: "PUT",
    body: JSON.stringify({ state }),
  });
  return body.data;
}

export const fetchAdminDashboard = () => fetchWorkspace("admin");
export const saveAdminDashboard = (state: unknown) =>
  saveWorkspace("admin", state);
export const fetchStudentDashboard = () => fetchWorkspace("student");
export const saveStudentDashboard = (state: unknown) =>
  saveWorkspace("student", state);
