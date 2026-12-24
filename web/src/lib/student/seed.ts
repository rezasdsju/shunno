import type { StudentData, StudentProfile } from "./types";

export const STUDENT_DATA_VERSION = 2;

export const EMPTY_STUDENT_PROFILE: StudentProfile = {
  name: "",
  email: "",
  academicLevel: "",
  board: "",
  stream: "",
  institution: "",
  goals: [],
  interests: [],
  preferences: {
    examAlerts: false,
    announcements: false,
    messages: false,
    email: false,
  },
};

export function createInitialStudentData(): StudentData {
  return {
    version: STUDENT_DATA_VERSION,
    profile: {
      ...EMPTY_STUDENT_PROFILE,
      goals: [],
      interests: [],
      preferences: { ...EMPTY_STUDENT_PROFILE.preferences },
    },
    courses: [],
    questions: [],
    materials: [],
    tests: [],
    exams: [],
    results: [],
    attempts: [],
    notifications: [],
    activities: [],
    performance: [],
    bookmarkedQuestionIds: [],
    bookmarkedMaterialIds: [],
    registeredExamIds: [],
  };
}
