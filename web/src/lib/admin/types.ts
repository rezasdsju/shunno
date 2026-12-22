export type Language = "en" | "bn";

export type LocalizedText = {
  en: string;
  bn: string;
};

export type QuestionType = "single" | "multiple" | "true-false";
export type QuestionStatus = "draft" | "review" | "published" | "archived";
export type Difficulty = "easy" | "medium" | "hard";

export type QuestionOption = {
  id: string;
  text: LocalizedText;
  correct: boolean;
};

export type Question = {
  id: string;
  code: string;
  type: QuestionType;
  prompt: LocalizedText;
  options: QuestionOption[];
  explanation: LocalizedText;
  difficulty: Difficulty;
  marks: number;
  tags: string[];
  status: QuestionStatus;
  levelId: string;
  classId?: string;
  groupId?: string;
  subjectId: string;
  chapterId?: string;
  topicId?: string;
  examCategoryId?: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  stats: {
    attempts: number;
    correctRate: number;
  };
};

export type AcademicNodeKind =
  | "level"
  | "class"
  | "group"
  | "subject"
  | "chapter"
  | "topic"
  | "department"
  | "admission"
  | "job"
  | "bcs";

export type AcademicNode = {
  id: string;
  kind: AcademicNodeKind;
  name: LocalizedText;
  parentId: string | null;
  code?: string;
  description?: LocalizedText;
  order?: number;
};

export type ExamStatus = "draft" | "scheduled" | "live" | "completed" | "archived";
export type ExamType = "academic" | "admission" | "job" | "bcs";
export type ExamAccess = "public" | "authenticated" | "assigned";

export type Exam = {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  instructions: LocalizedText;
  status: ExamStatus;
  type: ExamType;
  levelId: string;
  classId?: string;
  subjectId?: string;
  examCategoryId?: string;
  durationMinutes: number;
  totalMarks: number;
  passMark: number;
  negativeMarking: boolean;
  shuffleQuestions: boolean;
  showResult: boolean;
  questionIds: string[];
  selectionMode: "auto" | "manual";
  access: ExamAccess;
  attemptsAllowed: number;
  availability: {
    start: string;
    end: string;
  } | null;
  participants: number;
  submitted: number;
  avgScore: number;
  passRate: number;
  suspicious: number;
  author: string;
  createdAt: string;
  updatedAt: string;
};

export type AttemptStatus = "in-progress" | "submitted" | "expired";
export type IntegrityStatus = "clean" | "warning" | "flagged";

export type ExamAttempt = {
  id: string;
  examId: string;
  studentId: string;
  status: AttemptStatus;
  answered: number;
  total: number;
  startedAt: string;
  submittedAt?: string;
  score?: number;
  integrity: IntegrityStatus;
  flags: string[];
  timeRemainingMinutes?: number;
};

export type SubmissionStatus = "evaluated" | "pending" | "flagged";

export type SubmissionAnswer = {
  questionId: string;
  selectedOptionIds: string[];
  correct: boolean;
  marksAwarded: number;
};

export type Submission = {
  id: string;
  examId: string;
  studentId: string;
  score: number;
  totalMarks: number;
  percentage: number;
  rank: number;
  status: SubmissionStatus;
  submittedAt: string;
  timeSpentMinutes: number;
  flags: string[];
  answers: SubmissionAnswer[];
};

export type StudentStatus = "active" | "suspended" | "invited";
export type AuthProvider = "email" | "google";

export type Student = {
  id: string;
  name: string;
  email: string;
  phone: string;
  levelId: string;
  classId?: string;
  groupId?: string;
  status: StudentStatus;
  joinedAt: string;
  lastActive: string;
  examsTaken: number;
  avgScore: number;
  streak: number;
  authProvider: AuthProvider;
  emailVerified: boolean;
};

export type MaterialType = "pdf" | "note" | "slides" | "video" | "link";
export type MaterialStatus = "draft" | "review" | "published" | "archived";

export type Material = {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  type: MaterialType;
  status: MaterialStatus;
  levelId: string;
  subjectId: string;
  chapterId?: string;
  fileName: string;
  fileSizeMb: number;
  pages?: number;
  downloads: number;
  views: number;
  tags: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
};

export type ReportStatus = "open" | "in_review" | "resolved" | "dismissed";
export type ReportTarget = "question" | "answer" | "material";
export type Severity = "low" | "medium" | "high" | "critical";

export type ModerationReport = {
  id: string;
  targetType: ReportTarget;
  targetId: string;
  reason: string;
  details: string;
  reporter: string;
  severity: Severity;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
  resolutionNote?: string;
};

export type AnnouncementStatus = "draft" | "scheduled" | "sent";
export type Audience = "all" | "ssc" | "hsc" | "admission" | "job" | "bcs";
export type Channel = "in_app" | "email" | "push" | "all";

export type Announcement = {
  id: string;
  title: LocalizedText;
  message: LocalizedText;
  audience: Audience;
  channel: Channel;
  status: AnnouncementStatus;
  scheduledAt?: string;
  sentAt?: string;
  reach: number;
  openRate: number;
  author: string;
  createdAt: string;
};

export type AdminRole = "super_admin" | "admin" | "editor" | "moderator" | "analyst";
export type TeamStatus = "active" | "invited" | "suspended";

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: TeamStatus;
  lastActive: string;
  joinedAt: string;
};

export type AuditSeverity = "low" | "medium" | "high" | "critical";

export type AuditLog = {
  id: string;
  actorId?: string;
  actorName: string;
  action: string;
  target: string;
  ip: string;
  severity: AuditSeverity;
  timestamp: string;
  metadata?: Record<string, string>;
};

export type PlatformSettings = {
  platformName: string;
  tagline: LocalizedText;
  supportEmail: string;
  supportPhone: string;
  timezone: string;
  defaultLanguage: Language;
  dateFormat: "dmy" | "mdy";
  timeFormat: "12" | "24";
  academicYear: string;
  defaultDuration: number;
  defaultPassMark: number;
  defaultAttempts: number;
  defaultShuffle: boolean;
  defaultNegativeMarking: boolean;
  defaultShowResult: boolean;
  registrationOpen: boolean;
  maintenanceMode: boolean;
  contentReviewRequired: boolean;
  emailNotifications: boolean;
  adminDigest: boolean;
  moderationAlerts: boolean;
  weeklyReport: boolean;
  twoFactor: boolean;
  sessionTimeout: number;
  passwordPolicy: "standard" | "strong";
  auditRetention: number;
};

export type ActivityKind =
  | "question"
  | "exam"
  | "student"
  | "material"
  | "report"
  | "announcement"
  | "team";

export type ActivityItem = {
  id: string;
  kind: ActivityKind;
  title: LocalizedText;
  actor: string;
  timestamp: string;
  href?: string;
};

export type AdminAlert = {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  severity: Severity;
  href: string;
  time: string;
};

export type TrendPoint = {
  date: string;
  value: number;
  secondary?: number;
};

export type NamedMetric = {
  id: string;
  label: LocalizedText;
  value: number;
  secondary?: number;
};

export type AdminState = {
  version: number;
  questions: Question[];
  academicNodes: AcademicNode[];
  exams: Exam[];
  attempts: ExamAttempt[];
  submissions: Submission[];
  students: Student[];
  materials: Material[];
  reports: ModerationReport[];
  announcements: Announcement[];
  team: TeamMember[];
  auditLogs: AuditLog[];
  settings: PlatformSettings;
  activities: ActivityItem[];
  alerts: AdminAlert[];
  registrations: TrendPoint[];
  participation: TrendPoint[];
  engagement: NamedMetric[];
  difficultyMix: NamedMetric[];
};

export type AdminStore = AdminState & {
  hydrated: boolean;
  addQuestions: (questions: Question[]) => void;
  upsertQuestion: (question: Question) => void;
  deleteQuestion: (id: string) => void;
  duplicateQuestion: (id: string) => void;
  setQuestionStatus: (ids: string[], status: QuestionStatus) => void;
  upsertAcademicNode: (node: AcademicNode) => void;
  deleteAcademicNode: (id: string) => void;
  upsertExam: (exam: Exam) => void;
  deleteExam: (id: string) => void;
  duplicateExam: (id: string) => void;
  setExamStatus: (id: string, status: ExamStatus) => void;
  upsertMaterial: (material: Material) => void;
  deleteMaterial: (id: string) => void;
  setMaterialStatus: (id: string, status: MaterialStatus) => void;
  upsertAnnouncement: (announcement: Announcement) => void;
  deleteAnnouncement: (id: string) => void;
  setAnnouncementStatus: (id: string, status: AnnouncementStatus) => void;
  setReportStatus: (id: string, status: ReportStatus, note?: string) => void;
  setStudentStatus: (id: string, status: StudentStatus) => void;
  upsertTeamMember: (member: TeamMember) => void;
  deleteTeamMember: (id: string) => void;
  updateSettings: (settings: PlatformSettings) => void;
  resetDemoData: () => void;
};
