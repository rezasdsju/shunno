"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { WorkspaceErrorScreen, WorkspaceLoadingScreen } from "@/components/shared/workspace-gate";
import { fetchAdminDashboard, saveAdminDashboard } from "@/lib/dashboard-api";
import {
  createInitialState,
  DEMO_STORAGE_VERSION,
} from "@/lib/admin/seed";
import type {
  AdminState,
  AdminStore,
  AnnouncementStatus,
  AuditLog,
  AuditSeverity,
  ExamStatus,
  MaterialStatus,
  QuestionStatus,
  ReportStatus,
  StudentStatus,
} from "@/lib/admin/types";

type Action =
  | { type: "hydrate"; state: AdminState }
  | { type: "question.upsert"; question: AdminState["questions"][number] }
  | { type: "question.add"; questions: AdminState["questions"] }
  | { type: "question.delete"; id: string }
  | { type: "question.duplicate"; id: string }
  | { type: "question.status"; ids: string[]; status: QuestionStatus }
  | { type: "academic.upsert"; node: AdminState["academicNodes"][number] }
  | { type: "academic.delete"; id: string }
  | { type: "exam.upsert"; exam: AdminState["exams"][number] }
  | { type: "exam.delete"; id: string }
  | { type: "exam.duplicate"; id: string }
  | { type: "exam.status"; id: string; status: ExamStatus }
  | { type: "material.upsert"; material: AdminState["materials"][number] }
  | { type: "material.delete"; id: string }
  | { type: "material.status"; id: string; status: MaterialStatus }
  | { type: "announcement.upsert"; announcement: AdminState["announcements"][number] }
  | { type: "announcement.delete"; id: string }
  | { type: "announcement.status"; id: string; status: AnnouncementStatus }
  | { type: "report.status"; id: string; status: ReportStatus; note?: string }
  | { type: "student.status"; id: string; status: StudentStatus }
  | { type: "team.upsert"; member: AdminState["team"][number] }
  | { type: "team.delete"; id: string }
  | { type: "settings.update"; settings: AdminState["settings"] }
  | { type: "reset" };

function createId(prefix: string) {
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${suffix}`;
}

const SYSTEM_ACTOR_ID = "current-admin";
const SYSTEM_ACTOR_NAME = "Administrator";

function withAudit(
  state: AdminState,
  action: string,
  target: string,
  severity: AuditSeverity = "medium",
): AuditLog[] {
  const log: AuditLog = {
    id: createId("aud"),
    actorId: SYSTEM_ACTOR_ID,
    actorName: SYSTEM_ACTOR_NAME,
    action,
    target,
    ip: "10.0.1.24",
    severity,
    timestamp: new Date().toISOString(),
    metadata: {
      "Request ID": createId("req"),
      "User agent": "Admin console · browser preview",
    },
  };
  return [log, ...state.auditLogs].slice(0, 400);
}

function reducer(state: AdminState, action: Action): AdminState {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "question.upsert": {
      const exists = state.questions.some((item) => item.id === action.question.id);
      const questions = exists
        ? state.questions.map((item) =>
            item.id === action.question.id ? action.question : item,
          )
        : [action.question, ...state.questions];
      return {
        ...state,
        questions,
        auditLogs: withAudit(
          state,
          exists ? "question.updated" : "question.published",
          `${action.question.code} · ${action.question.prompt.en}`,
        ),
      };
    }
    case "question.add": {
      if (action.questions.length === 0) {
        return state;
      }
      return {
        ...state,
        questions: [...action.questions, ...state.questions],
        auditLogs: withAudit(
          state,
          "bulk.import",
          `${action.questions.length} questions imported`,
          "medium",
        ),
      };
    }
    case "question.delete":
      return {
        ...state,
        questions: state.questions.filter((item) => item.id !== action.id),
        auditLogs: withAudit(state, "question.deleted", action.id, "high"),
      };
    case "question.duplicate": {
      const source = state.questions.find((item) => item.id === action.id);
      if (!source) {
        return state;
      }
      const copy = {
        ...source,
        id: createId("q"),
        code: `${source.code}-COPY`,
        status: "draft" as const,
        author: SYSTEM_ACTOR_NAME,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        stats: { attempts: 0, correctRate: 0 },
        options: source.options.map((option, index) => ({
          ...option,
          id: `${createId("opt")}-${index}`,
        })),
      };
      return {
        ...state,
        questions: [copy, ...state.questions],
        auditLogs: withAudit(state, "question.updated", `${source.code} duplicated`, "low"),
      };
    }
    case "question.status": {
      if (action.ids.length === 0) {
        return state;
      }
      const ids = new Set(action.ids);
      return {
        ...state,
        questions: state.questions.map((item) =>
          ids.has(item.id)
            ? { ...item, status: action.status, updatedAt: new Date().toISOString() }
            : item,
        ),
        auditLogs: withAudit(
          state,
          action.status === "published" ? "question.published" : "question.updated",
          `${action.ids.length} question${action.ids.length === 1 ? "" : "s"} → ${action.status}`,
          action.status === "published" ? "medium" : "low",
        ),
      };
    }
    case "academic.upsert": {
      const exists = state.academicNodes.some((item) => item.id === action.node.id);
      return {
        ...state,
        academicNodes: exists
          ? state.academicNodes.map((item) =>
              item.id === action.node.id ? action.node : item,
            )
          : [...state.academicNodes, action.node],
        auditLogs: withAudit(
          state,
          "settings.updated",
          `${exists ? "Updated" : "Created"} academic node · ${action.node.name.en}`,
          "low",
        ),
      };
    }
    case "academic.delete":
      return {
        ...state,
        academicNodes: state.academicNodes.filter((item) => item.id !== action.id),
        auditLogs: withAudit(state, "settings.updated", `Deleted academic node · ${action.id}`, "high"),
      };
    case "exam.upsert": {
      const exists = state.exams.some((item) => item.id === action.exam.id);
      return {
        ...state,
        exams: exists
          ? state.exams.map((item) =>
              item.id === action.exam.id ? action.exam : item,
            )
          : [action.exam, ...state.exams],
        auditLogs: withAudit(
          state,
          exists ? "exam.created" : "exam.created",
          `${action.exam.title.en}`,
          "medium",
        ),
      };
    }
    case "exam.delete":
      return {
        ...state,
        exams: state.exams.filter((item) => item.id !== action.id),
        auditLogs: withAudit(state, "exam.archived", `Deleted ${action.id}`, "high"),
      };
    case "exam.duplicate": {
      const source = state.exams.find((item) => item.id === action.id);
      if (!source) {
        return state;
      }
      const copy = {
        ...source,
        id: createId("exam"),
        title: { ...source.title, en: `${source.title.en} (copy)` },
        status: "draft" as const,
        availability: null,
        participants: 0,
        submitted: 0,
        avgScore: 0,
        passRate: 0,
        suspicious: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        exams: [copy, ...state.exams],
        auditLogs: withAudit(state, "exam.duplicated", source.title.en, "low"),
      };
    }
    case "exam.status": {
      const exam = state.exams.find((item) => item.id === action.id);
      return {
        ...state,
        exams: state.exams.map((item) =>
          item.id === action.id
            ? { ...item, status: action.status, updatedAt: new Date().toISOString() }
            : item,
        ),
        auditLogs: withAudit(
          state,
          action.status === "archived"
            ? "exam.archived"
            : action.status === "live" || action.status === "scheduled"
              ? "exam.published"
              : "exam.created",
          exam?.title.en ?? action.id,
          action.status === "archived" ? "high" : "medium",
        ),
      };
    }
    case "material.upsert": {
      const exists = state.materials.some((item) => item.id === action.material.id);
      return {
        ...state,
        materials: exists
          ? state.materials.map((item) =>
              item.id === action.material.id ? action.material : item,
            )
          : [action.material, ...state.materials],
        auditLogs: withAudit(
          state,
          exists ? "settings.updated" : "material.published",
          action.material.title.en,
          "low",
        ),
      };
    }
    case "material.delete":
      return {
        ...state,
        materials: state.materials.filter((item) => item.id !== action.id),
        auditLogs: withAudit(state, "settings.updated", `Deleted material · ${action.id}`, "high"),
      };
    case "material.status":
      return {
        ...state,
        materials: state.materials.map((item) =>
          item.id === action.id
            ? {
                ...item,
                status: action.status,
                updatedAt: new Date().toISOString(),
                publishedAt:
                  action.status === "published"
                    ? new Date().toISOString()
                    : item.publishedAt,
              }
            : item,
        ),
        auditLogs: withAudit(
          state,
          action.status === "published" ? "material.published" : "settings.updated",
          `${action.id} → ${action.status}`,
          "low",
        ),
      };
    case "announcement.upsert": {
      const exists = state.announcements.some(
        (item) => item.id === action.announcement.id,
      );
      return {
        ...state,
        announcements: exists
          ? state.announcements.map((item) =>
              item.id === action.announcement.id ? action.announcement : item,
            )
          : [action.announcement, ...state.announcements],
        auditLogs: withAudit(
          state,
          action.announcement.status === "sent" ? "announcement.sent" : "settings.updated",
          action.announcement.title.en,
          "medium",
        ),
      };
    }
    case "announcement.delete":
      return {
        ...state,
        announcements: state.announcements.filter((item) => item.id !== action.id),
        auditLogs: withAudit(state, "settings.updated", `Deleted announcement · ${action.id}`, "high"),
      };
    case "announcement.status":
      return {
        ...state,
        announcements: state.announcements.map((item) =>
          item.id === action.id
            ? {
                ...item,
                status: action.status,
                sentAt: action.status === "sent" ? new Date().toISOString() : item.sentAt,
              }
            : item,
        ),
        auditLogs: withAudit(
          state,
          action.status === "sent" ? "announcement.sent" : "settings.updated",
          `${action.id} → ${action.status}`,
          "medium",
        ),
      };
    case "report.status": {
      const report = state.reports.find((item) => item.id === action.id);
      return {
        ...state,
        reports: state.reports.map((item) =>
          item.id === action.id
            ? {
                ...item,
                status: action.status,
                updatedAt: new Date().toISOString(),
                resolutionNote: action.note || item.resolutionNote,
              }
            : item,
        ),
        auditLogs: withAudit(
          state,
          "report.resolved",
          `${report?.id ?? action.id} → ${action.status}`,
          action.status === "resolved" ? "medium" : "low",
        ),
      };
    }
    case "student.status": {
      const student = state.students.find((item) => item.id === action.id);
      return {
        ...state,
        students: state.students.map((item) =>
          item.id === action.id ? { ...item, status: action.status } : item,
        ),
        auditLogs: withAudit(
          state,
          action.status === "suspended" ? "student.suspended" : "student.reactivated",
          `${student?.name ?? action.id} · ${action.status}`,
          action.status === "suspended" ? "high" : "medium",
        ),
      };
    }
    case "team.upsert": {
      const exists = state.team.some((item) => item.id === action.member.id);
      return {
        ...state,
        team: exists
          ? state.team.map((item) =>
              item.id === action.member.id ? action.member : item,
            )
          : [...state.team, action.member],
        auditLogs: withAudit(
          state,
          exists ? "settings.updated" : "team.invited",
          `${action.member.name} · ${action.member.role}`,
          "medium",
        ),
      };
    }
    case "team.delete":
      return {
        ...state,
        team: state.team.filter((item) => item.id !== action.id),
        auditLogs: withAudit(state, "settings.updated", `Removed team member · ${action.id}`, "high"),
      };
    case "settings.update":
      return {
        ...state,
        settings: action.settings,
        auditLogs: withAudit(state, "settings.updated", "Platform settings", "high"),
      };
    case "reset":
      return createInitialState();
    default:
      return state;
  }
}

const AdminStoreContext = createContext<AdminStore | null>(null);

const ADMIN_STATE_ARRAY_KEYS = [
  "questions",
  "academicNodes",
  "exams",
  "attempts",
  "submissions",
  "students",
  "materials",
  "reports",
  "announcements",
  "team",
  "auditLogs",
  "activities",
  "alerts",
  "registrations",
  "participation",
  "engagement",
  "difficultyMix",
] as const satisfies ReadonlyArray<keyof AdminState>;

function isAdminState(value: unknown): value is AdminState {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    ADMIN_STATE_ARRAY_KEYS.every((key) => Array.isArray(candidate[key])) &&
    Boolean(candidate.settings) &&
    typeof candidate.settings === "object" &&
    !Array.isArray(candidate.settings)
  );
}

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const skipNextSaveRef = useRef(false);
  const lastSaveErrorAtRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function loadWorkspace() {
      try {
        const snapshot = await fetchAdminDashboard();
        if (cancelled) {
          return;
        }

        let nextState: AdminState;
        const savedState = snapshot.state;
        if (
          savedState &&
          typeof savedState === "object" &&
          isAdminState(savedState) &&
          savedState.version === DEMO_STORAGE_VERSION
        ) {
          nextState = savedState;
        } else {
          nextState = createInitialState();
          await saveAdminDashboard(nextState);
          if (cancelled) {
            return;
          }
        }

        skipNextSaveRef.current = true;
        dispatch({ type: "hydrate", state: nextState });
        if (!cancelled) {
          setStatus("ready");
        }
      } catch {
        if (!cancelled) {
          setStatus("error");
        }
      }
    }

    void loadWorkspace();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (status !== "ready") {
      return;
    }
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void saveAdminDashboard(state).catch((error: unknown) => {
        const now = Date.now();
        if (now - lastSaveErrorAtRef.current > 4000) {
          lastSaveErrorAtRef.current = now;
          toast.error("Changes could not be saved", {
            description:
              error instanceof Error
                ? error.message
                : "Please check your connection and try again.",
          });
        }
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [state, status]);

  const store = useMemo<AdminStore>(
    () => ({
      ...state,
      hydrated: true,
      addQuestions: (questions) => dispatch({ type: "question.add", questions }),
      upsertQuestion: (question) => dispatch({ type: "question.upsert", question }),
      deleteQuestion: (id) => dispatch({ type: "question.delete", id }),
      duplicateQuestion: (id) => dispatch({ type: "question.duplicate", id }),
      setQuestionStatus: (ids, status) =>
        dispatch({ type: "question.status", ids, status }),
      upsertAcademicNode: (node) => dispatch({ type: "academic.upsert", node }),
      deleteAcademicNode: (id) => dispatch({ type: "academic.delete", id }),
      upsertExam: (exam) => dispatch({ type: "exam.upsert", exam }),
      deleteExam: (id) => dispatch({ type: "exam.delete", id }),
      duplicateExam: (id) => dispatch({ type: "exam.duplicate", id }),
      setExamStatus: (id, status) => dispatch({ type: "exam.status", id, status }),
      upsertMaterial: (material) => dispatch({ type: "material.upsert", material }),
      deleteMaterial: (id) => dispatch({ type: "material.delete", id }),
      setMaterialStatus: (id, status) => dispatch({ type: "material.status", id, status }),
      upsertAnnouncement: (announcement) =>
        dispatch({ type: "announcement.upsert", announcement }),
      deleteAnnouncement: (id) => dispatch({ type: "announcement.delete", id }),
      setAnnouncementStatus: (id, status) =>
        dispatch({ type: "announcement.status", id, status }),
      setReportStatus: (id, status, note) =>
        dispatch({ type: "report.status", id, status, note }),
      setStudentStatus: (id, status) => dispatch({ type: "student.status", id, status }),
      upsertTeamMember: (member) => dispatch({ type: "team.upsert", member }),
      deleteTeamMember: (id) => dispatch({ type: "team.delete", id }),
      updateSettings: (settings) => dispatch({ type: "settings.update", settings }),
      resetDemoData: () => dispatch({ type: "reset" }),
    }),
    [state],
  );

  if (status === "loading") {
    return <WorkspaceLoadingScreen label={tCommon("loading")} />;
  }

  if (status === "error") {
    return (
      <WorkspaceErrorScreen
        title={tCommon("error")}
        description={tCommon("errorHint")}
        retryLabel={tActions("retry")}
        onRetry={() => {
          setStatus("loading");
          setReloadKey((current) => current + 1);
        }}
      />
    );
  }

  return (
    <AdminStoreContext.Provider value={store}>
      {children}
    </AdminStoreContext.Provider>
  );
}

export function useAdminStore() {
  const store = useContext(AdminStoreContext);
  if (!store) {
    throw new Error("useAdminStore must be used inside AdminDataProvider.");
  }
  return store;
}
