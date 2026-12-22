"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import { createInitialStudentData } from "./seed";
import type {
  ActivityItem,
  PracticeAttempt,
  StudentData,
  StudentProfile,
} from "./types";

const STORAGE_KEY = "shunno-student-dashboard:v1";

function loadStudentData(): StudentData | null {
  try {
    if (typeof window === "undefined") {
      return null;
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<StudentData>;
    if (
      !parsed.profile ||
      !Array.isArray(parsed.questions) ||
      !Array.isArray(parsed.courses) ||
      !Array.isArray(parsed.attempts)
    ) {
      return null;
    }

    return parsed as StudentData;
  } catch {
    return null;
  }
}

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

export function StudentDataProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(studentReducer, undefined, () => {
    return loadStudentData() ?? createInitialStudentData();
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Local preview data is optional; the in-memory dashboard still works.
    }
  }, [data]);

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