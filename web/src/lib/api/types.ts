export type QuestionType =
  | "mcq"
  | "single_choice"
  | "multiple_choice"
  | "true_false";

export type Difficulty = "easy" | "medium" | "hard";

export type PublicQuestion = {
  id: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  chapterId: string | null;
  chapterName: string | null;
  type: QuestionType;
  question: string;
  options: string[];
  difficulty: Difficulty;
  marks: number;
  examSources: string[];
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type PaginatedResponse<T> = {
  data: T[];
  meta: PaginationMeta;
};

export type ApiErrorDetail = {
  path: string;
  message: string;
};

export type ApiErrorEnvelope = {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: ApiErrorDetail[];
  };
};

export type PublicClass = {
  id: string;
  name: string;
  code: string;
  level: string;
};

export type PublicSubject = {
  id: string;
  name: string;
  code: string;
  classId: string;
  className: string;
  classCode: string;
};

export type PublicChapter = {
  id: string;
  name: string;
  code: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
};

export type AdminQuestionStatus =
  | "active"
  | "inactive"
  | "draft"
  | "review"
  | "published"
  | "archived";

export type AdminQuestion = PublicQuestion & {
  correctIndexes: number[];
  explanation: string;
  status: AdminQuestionStatus;
  code?: string;
  tags: string[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type AdminQuestionInput = {
  classId: string;
  subjectId: string;
  chapterId: string | null;
  type: QuestionType;
  question: string;
  options: string[];
  correctIndexes: number[];
  explanation: string;
  difficulty: Difficulty;
  marks: number;
  status?: AdminQuestionStatus;
  code?: string;
  tags?: string[];
  examSources?: string[];
};

export type AdminAcademicClass = PublicClass & {
  status?: string;
};

export type AdminAcademicSubject = PublicSubject & {
  status?: string;
};

export type AdminAcademicChapter = PublicChapter & {
  status?: string;
};

export type AdminAcademics = {
  classes: AdminAcademicClass[];
  subjects: AdminAcademicSubject[];
  chapters: AdminAcademicChapter[];
};

export type InstantExamScope =
  | { type: "subject"; subjectId: string }
  | { type: "chapters"; chapterIds: string[] };

export type InstantExamSubjectOption = {
  id: string;
  name: string;
  questionCount: number;
};

export type InstantExamChapterOption = {
  id: string;
  name: string;
  subjectId: string;
  subjectName: string;
  questionCount: number;
};

export type InstantExamOptions = {
  subjects: InstantExamSubjectOption[];
  chapters: InstantExamChapterOption[];
};

export type InstantExamSuggestion = {
  chapterId: string;
  chapterName: string;
  subjectId: string;
  subjectName: string;
  classId: string;
  className: string;
  questionCount: number;
  recommendedCount: number;
};

export type InstantExamSuggestions = {
  requestedClassId: string | null;
  matchedClass: boolean;
  suggestions: InstantExamSuggestion[];
};

export type InstantExamReviewAnswer = {
  questionId: string;
  selectedIndexes: number[];
  correctIndexes: number[];
  correct: boolean;
  marksAwarded: number;
  explanation?: string;
};

export type InstantExamResult = {
  score: number;
  totalMarks: number;
  percent: number;
  correctCount: number;
  totalCount: number;
  timeSpentSeconds: number;
  answers: InstantExamReviewAnswer[];
};

export type InstantExamSession = {
  id: string;
  status: "active" | "submitted";
  durationMinutes: number;
  durationSeconds: number;
  startedAt: string;
  expiresAt: string;
  serverTime: string;
  questions: PublicQuestion[];
  result?: InstantExamResult;
};

export type CreateInstantExamInput = {
  scope: InstantExamScope;
  questionCount: number;
  durationMinutes?: number;
};

export type SubmitInstantExamInput = {
  answers: Array<{
    questionId: string;
    selectedIndexes: number[];
  }>;
};

export type PracticeSubjectOption = {
  id: string;
  name: string;
  classId: string;
  className: string;
  questionCount: number;
};

export type PracticeChapterOption = {
  id: string;
  name: string;
  subjectId: string;
  subjectName: string;
  questionCount: number;
};

export type PracticeOptions = {
  subjects: PracticeSubjectOption[];
  chapters: PracticeChapterOption[];
};

export type PracticeQuestionMeta = {
  subjectId?: string;
  chapterId?: string;
  limit: number;
  available: number;
  remaining: number;
  hasMore: boolean;
};

export type PracticeQuestionPage = {
  questions: PublicQuestion[];
  meta: PracticeQuestionMeta;
};

export type PracticeAnswerReview = {
  questionId: string;
  selectedIndexes: number[];
  correctIndexes: number[];
  correct: boolean;
  explanation?: string;
};

export type UserRole = "admin" | "student";

export type ProfileView = {
  userId: string;
  role: UserRole;
  name: string;
  email: string;
  image: string | null;
  classId: string | null;
  className: string | null;
  classCode: string | null;
  institution: string;
  phone: string;
  bio: string;
  updatedAt: string | null;
};

export type ProfileUpdateInput = {
  name: string;
  image?: string | null;
  classId?: string | null;
  institution?: string;
  phone?: string;
  bio?: string;
};

export type StudentExamStats = {
  overview: {
    examsTaken: number;
    averagePercent: number;
    bestPercent: number;
    totalQuestions: number;
    correctAnswers: number;
    accuracyPercent: number;
    totalTimeSeconds: number;
    totalScore: number;
    totalMarks: number;
  };
  recentAttempts: Array<{
    sessionId: string;
    submittedAt: string;
    percent: number;
    score: number;
    totalMarks: number;
    correctCount: number;
    totalCount: number;
    timeSpentSeconds: number;
    subjectName: string | null;
    chapterNames: string[];
  }>;
  bySubject: Array<{
    subjectName: string;
    attempts: number;
    correctCount: number;
    totalCount: number;
    accuracyPercent: number;
  }>;
  ranking: {
    rank: number | null;
    totalStudents: number;
    averagePercent: number | null;
    leaderboard: Array<{
      rank: number;
      displayName: string;
      averagePercent: number;
      examsTaken: number;
      isCurrentUser: boolean;
    }>;
  };
};

export type AiChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AiChatResult = {
  reply: string;
  model: string;
  fallbackUsed: boolean;
};

export type LocalizedNotificationsText = {
  en: string;
  bn: string;
};

export type DashboardNotification = {
  id: string;
  type: string;
  title: LocalizedNotificationsText;
  body: LocalizedNotificationsText;
  href: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
};

export type NotificationListResult = {
  data: DashboardNotification[];
  meta: {
    total: number;
    unreadCount: number;
  };
};

export type AdminSearchQuestion = {
  id: string;
  question: string;
  subjectName: string;
  chapterName: string | null;
  className: string;
  difficulty: string;
  status: string;
  code: string | null;
  updatedAt: string | null;
};

export type AdminSearchSubject = {
  id: string;
  name: string;
  code: string;
  className: string;
  classId: string;
};

export type AdminSearchChapter = {
  id: string;
  name: string;
  code: string;
  subjectName: string;
  subjectId: string;
  className: string;
};

export type AdminSearchStudent = {
  id: string;
  name: string;
  email: string;
};

export type AdminSearchResult = {
  data: {
    query: string;
    questions: AdminSearchQuestion[];
    subjects: AdminSearchSubject[];
    chapters: AdminSearchChapter[];
    students: AdminSearchStudent[];
  };
  meta: {
    query: string;
    counts: {
      questions: number;
      subjects: number;
      chapters: number;
      students: number;
    };
  };
};

export type StudentSearchQuestion = {
  id: string;
  question: string;
  subjectId: string;
  subjectName: string;
  chapterId: string | null;
  chapterName: string | null;
  classId: string;
  className: string;
  difficulty: string;
  marks: number;
};

export type StudentSearchSubject = {
  id: string;
  name: string;
  code: string;
  className: string;
  classId: string;
  questionCount: number;
};

export type StudentSearchChapter = {
  id: string;
  name: string;
  code: string;
  subjectName: string;
  subjectId: string;
  className: string;
  questionCount: number;
};

export type StudentSearchExam = {
  sessionId: string;
  submittedAt: string;
  percent: number;
  score: number;
  totalMarks: number;
  correctCount: number;
  totalCount: number;
  subjectName: string | null;
  chapterNames: string[];
};

export type StudentSearchNotification = {
  id: string;
  type: string;
  title: LocalizedNotificationsText;
  body: LocalizedNotificationsText;
  href: string | null;
  read: boolean;
  createdAt: string;
};

export type StudentSearchResult = {
  data: {
    query: string;
    questions: StudentSearchQuestion[];
    subjects: StudentSearchSubject[];
    chapters: StudentSearchChapter[];
    exams: StudentSearchExam[];
    notifications: StudentSearchNotification[];
  };
  meta: {
    query: string;
    counts: {
      questions: number;
      subjects: number;
      chapters: number;
      exams: number;
      notifications: number;
    };
  };
};

export type AdminOverview = {
  counts: {
    questions: {
      total: number;
      published: number;
      draft: number;
      review: number;
      archived: number;
      active: number;
      inactive: number;
    };
    subjects: number;
    chapters: number;
    classes: number;
    students: number;
    admins: number;
    examSessions: {
      total: number;
      submitted: number;
      active: number;
    };
  };
  difficultyMix: {
    easy: number;
    medium: number;
    hard: number;
  };
  recentQuestions: Array<{
    id: string;
    question: string;
    subjectName: string;
    chapterName: string | null;
    difficulty: string;
    status: string;
    updatedAt: string | null;
  }>;
  recentSubmissions: Array<{
    sessionId: string;
    ownerName: string | null;
    submittedAt: string;
    percent: number;
    score: number;
    totalMarks: number;
    correctCount: number;
    totalCount: number;
  }>;
  topSubjects: Array<{
    id: string;
    name: string;
    code: string;
    questionCount: number;
  }>;
};
