import type { AdminState, PlatformSettings } from "@/lib/admin/types";

export const DEMO_STORAGE_KEY = "shunno-admin-preview-v1";
export const DEMO_STORAGE_VERSION = 2;

export const DEFAULT_SETTINGS: PlatformSettings = {
  platformName: "SHUNNO",
  tagline: {
    en: "Learn smarter. Prepare better. Achieve more.",
    bn: "স্মার্টভাবে শিখুন। ভালোভাবে প্রস্তুতি নিন। আরও অর্জন করুন।",
  },
  supportEmail: "support@shunno.edu.bd",
  supportPhone: "+880 1700 000000",
  timezone: "Asia/Dhaka",
  defaultLanguage: "bn",
  dateFormat: "dmy",
  timeFormat: "12",
  academicYear: "2026",
  defaultDuration: 30,
  defaultPassMark: 50,
  defaultAttempts: 1,
  defaultShuffle: true,
  defaultNegativeMarking: false,
  defaultShowResult: true,
  registrationOpen: true,
  maintenanceMode: false,
  contentReviewRequired: true,
  emailNotifications: true,
  adminDigest: true,
  moderationAlerts: true,
  weeklyReport: false,
  twoFactor: false,
  sessionTimeout: 7,
  passwordPolicy: "standard",
  auditRetention: 180,
};

export function createInitialState(): AdminState {
  return {
    version: DEMO_STORAGE_VERSION,
    questions: [],
    academicNodes: [],
    exams: [],
    attempts: [],
    submissions: [],
    students: [],
    materials: [],
    reports: [],
    announcements: [],
    team: [],
    auditLogs: [],
    settings: { ...DEFAULT_SETTINGS },
    activities: [],
    alerts: [],
    registrations: [],
    participation: [],
    engagement: [],
    difficultyMix: [],
  };
}
