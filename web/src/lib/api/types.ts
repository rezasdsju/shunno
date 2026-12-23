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
  chapterId: string;
  chapterName: string;
  type: QuestionType;
  question: string;
  options: string[];
  difficulty: Difficulty;
  marks: number;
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
  classCode: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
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

export type QuestionStatus =
  | "active"
  | "inactive"
  | "draft"
  | "review"
  | "published"
  | "archived";

export type AdminQuestion = PublicQuestion & {
  correctIndexes: number[];
  explanation: string;
  status: QuestionStatus;
  code?: string;
  tags: string[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type AdminQuestionInput = {
  classId: string;
  subjectId: string;
  chapterId: string;
  type: QuestionType;
  question: string;
  options: string[];
  correctIndexes: number[];
  explanation: string;
  difficulty?: Difficulty;
  marks?: number;
  status?: QuestionStatus;
  code?: string;
  tags?: string[];
};

export type AdminAcademicItem = {
  id: string;
  name: string;
  code: string;
  status?: string;
  level?: string;
  classId?: string;
  className?: string;
  classCode?: string;
  subjectId?: string;
  subjectName?: string;
  subjectCode?: string;
};

export type AdminAcademics = {
  classes: AdminAcademicItem[];
  subjects: AdminAcademicItem[];
  chapters: AdminAcademicItem[];
};

export type ProfileView = {
  userId: string;
  role: "admin" | "student";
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
