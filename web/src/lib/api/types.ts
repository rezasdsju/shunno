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
