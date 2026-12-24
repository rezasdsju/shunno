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
import {
  fetchStudentDashboard,
  saveStudentDashboard,
} from "@/lib/dashboard-api";
import {
  createInitialStudentData,
  STUDENT_DATA_VERSION,
} from "./seed";
import type {
  ActivityItem,
  PracticeAttempt,
  StudentData,
  StudentProfile,
} from "./types";

type StudentAction =
  | { type: "toggleQuestionBookmark"; id: string }
  | { type: "toggleMaterialBookmark"; id: string }
  | {
      type: "submitAttempt";
      attempt: PracticeAttempt;
      activity: ActivityItem;
    }
  | {
      type: "toggleExamRegistration";
      examId: string;
      examTitle: string;
      activity: ActivityItem;
    }
  | {
      type: "markNotificationRead";
      id: string;
    }
  | { type: "markAllNotificationsRead" }
  | {
      type: "saveProfile";
      profile: StudentProfile;
      activity: ActivityItem;
    }
  | {
      type: "completeLesson";
      courseId: string;
      courseTitle: string;
      lessonId: string;
      lessonTitle: string;
      activity: ActivityItem;
    }
  | { type: "hydrate"; state: StudentData }
  | { type: "reset" };

function toggleId(values: string[], id: string): string[] {
  return values.includes(id)
    ? values.filter((value) => value !== id)
    : [...values, id];
}

function studentReducer(
  state: StudentData,
  action: StudentAction,
): StudentData {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "toggleQuestionBookmark":
      return {
        ...state,
        bookmarkedQuestionIds: toggleId(
          state.bookmarkedQuestionIds,
          action.id,
        ),
      };
    case "toggleMaterialBookmark":
      return {
        ...state,
        bookmarkedMaterialIds: toggleId(
          state.bookmarkedMaterialIds,
          action.id,
        ),
      };
    case "submitAttempt":
      return {
        ...state,
        attempts: [action.attempt, ...state.attempts],
        activities: [action.activity, ...state.activities].slice(0, 20),
      };
    case "toggleExamRegistration": {
      const registered = toggleId(state.registeredExamIds, action.examId);
      return {
        ...state,
        registeredExamIds: registered,
        activities: [action.activity, ...state.activities].slice(0, 20),
      };
    }
    case "markNotificationRead":
      return {
        ...state,
        notifications: state.notifications.map((notification) =>
          notification.id === action.id
            ? { ...notification, read: true }
            : notification,
        ),
      };
    case "markAllNotificationsRead":
      return {
        ...state,
        notifications: state.notifications.map((notification) => ({
          ...notification,
          read: true,
        })),
      };
    case "saveProfile":
      return {
        ...state,
        profile: action.profile,
        activities: [action.activity, ...state.activities].slice(0, 20),
      };
    case "completeLesson": {
      const course = state.courses.find(
        (item) => item.id === action.courseId,
      );
      if (!course) {
        return state;
      }

      const completed = toggleId(course.completedLessonIds, action.lessonId);

      return {
        ...state,
        courses: state.courses.map((item) =>
          item.id === course.id ? { ...item, completedLessonIds: completed } : item,
        ),
        activities: [action.activity, ...state.activities].slice(0, 20),
      };
    }
    case "reset":
      return createInitialStudentData();
    default:
      return state;
  }
}

type StudentActions = {
  toggleQuestionBookmark: (id: string) => void;
  toggleMaterialBookmark: (id: string) => void;
  submitAttempt: (attempt: PracticeAttempt) => void;
  toggleExamRegistration: (examId: string, examTitle: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  saveProfile: (profile: StudentProfile) => void;
  completeLesson: (options: {
    courseId: string;
    courseTitle: string;
    lessonId: string;
    lessonTitle: string;
  }) => void;
  resetDemoData: () => void;
};

type StudentContextValue = {
  data: StudentData;
  actions: StudentActions;
};

const StudentDataContext = createContext<StudentContextValue | null>(null);

const STUDENT_STATE_ARRAY_KEYS = [
  "courses",
  "questions",
  "materials",
  "tests",
  "exams",
  "results",
  "attempts",
  "notifications",
  "activities",
  "performance",
  "bookmarkedQuestionIds",
  "bookmarkedMaterialIds",
  "registeredExamIds",
] as const satisfies ReadonlyArray<keyof StudentData>;

function isStudentData(value: unknown): value is StudentData {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    STUDENT_STATE_ARRAY_KEYS.every((key) => Array.isArray(candidate[key])) &&
    Boolean(candidate.profile) &&
    typeof candidate.profile === "object" &&
    !Array.isArray(candidate.profile)
  );
}

export function StudentDataProvider({ children }: { children: ReactNode }) {
  const tActions = useTranslations("Student.actions");
  const [data, dispatch] = useReducer(studentReducer, undefined, createInitialStudentData);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const skipNextSaveRef = useRef(false);
  const lastSaveErrorAtRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function loadWorkspace() {
      try {
        const snapshot = await fetchStudentDashboard();
        if (cancelled) {
          return;
        }

        let nextData: StudentData;
        let shouldPersist = false;
        if (snapshot.state) {
          if (!isStudentData(snapshot.state)) {
            throw new Error("The saved student workspace is invalid.");
          }
          if (snapshot.state.version === STUDENT_DATA_VERSION) {
            nextData = snapshot.state;
          } else {
            // Replace legacy mock-seeded snapshots with an empty API-backed state.
            nextData = createInitialStudentData();
            shouldPersist = true;
          }
        } else {
          nextData = createInitialStudentData();
          shouldPersist = true;
        }

        if (shouldPersist) {
          await saveStudentDashboard(nextData);
          if (cancelled) {
            return;
          }
        }

        skipNextSaveRef.current = true;
        dispatch({ type: "hydrate", state: nextData });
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
      void saveStudentDashboard(data).catch((error: unknown) => {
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
  }, [data, status]);

  const actions = useMemo<StudentActions>(
    () => ({
      toggleQuestionBookmark: (id) =>
        dispatch({ type: "toggleQuestionBookmark", id }),
      toggleMaterialBookmark: (id) =>
        dispatch({ type: "toggleMaterialBookmark", id }),
      submitAttempt: (attempt) => {
        dispatch({
          type: "submitAttempt",
          attempt,
          activity: {
            id: `act-${attempt.id}`,
            title: `Scored ${attempt.percent}% on ${attempt.testTitle}`,
            description: "Your practice result is saved in your history.",
            type: "result",
            date: attempt.date,
          },
        });
      },
      toggleExamRegistration: (examId, examTitle) => {
        const registered = data.registeredExamIds.includes(examId);
        dispatch({
          type: "toggleExamRegistration",
          examId,
          examTitle,
          activity: {
            id: `act-${examId}-${registered ? "removed" : "added"}`,
            title: registered
              ? `Removed registration for ${examTitle}`
              : `Registered for ${examTitle}`,
            description: "Your exam registration has been updated.",
            type: "exam",
            date: new Date().toISOString(),
          },
        });
      },
      markNotificationRead: (id) =>
        dispatch({ type: "markNotificationRead", id }),
      markAllNotificationsRead: () => dispatch({ type: "markAllNotificationsRead" }),
      saveProfile: (profile) => {
        dispatch({
          type: "saveProfile",
          profile,
          activity: {
            id: `act-profile-${Date.now()}`,
            title: "Updated profile and preferences",
            description: "Your dashboard profile and settings were saved.",
            type: "profile",
            date: new Date().toISOString(),
          },
        });
      },
      completeLesson: ({
        courseId,
        courseTitle,
        lessonId,
        lessonTitle,
      }) => {
        dispatch({
          type: "completeLesson",
          courseId,
          courseTitle,
          lessonId,
          lessonTitle,
          activity: {
            id: `act-${courseId}-${lessonId}`,
            title: `Completed ${lessonTitle}`,
            description: `You made progress in ${courseTitle}.`,
            type: "learning",
            date: new Date().toISOString(),
          },
        });
      },
      resetDemoData: () => dispatch({ type: "reset" }),
    }),
    [data.registeredExamIds],
  );

  const value = useMemo<StudentContextValue>(
    () => ({ data, actions }),
    [data, actions],
  );

  if (status === "loading") {
    return <WorkspaceLoadingScreen label={tActions("loading")} />;
  }

  if (status === "error") {
    return (
      <WorkspaceErrorScreen
        title={tActions("loadErrorTitle")}
        description={tActions("loadErrorDescription")}
        retryLabel={tActions("retry")}
        onRetry={() => {
          setStatus("loading");
          setReloadKey((current) => current + 1);
        }}
      />
    );
  }

  return (
    <StudentDataContext.Provider value={value}>
      {children}
    </StudentDataContext.Provider>
  );
}

export function useStudentData(): StudentContextValue {
  const context = useContext(StudentDataContext);
  if (!context) {
    throw new Error("useStudentData must be used within StudentDataProvider.");
  }
  return context;
}