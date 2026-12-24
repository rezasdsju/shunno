export type AcademicLevel =
  | "primary"
  | "secondary"
  | "higher-secondary"
  | "university"
  | "admission"
  | "bcs"
  | "job";

export type QuestionType = "single" | "multiple" | "true-false";
export type Difficulty = "easy" | "medium" | "hard";

export type Question = {
  id: string;
  prompt: string;
  type: QuestionType;
  level: AcademicLevel;
  subject: string;
  chapter: string;
  topic: string;
  difficulty: Difficulty;
  marks: number;
  options: string[];
  correctAnswers: number[];
  explanation: string;
  tags: string[];
};

export type MaterialType = "notes" | "pdf" | "document" | "video";

export type Material = {
  id: string;
  title: string;
  type: MaterialType;
  subject: string;
  level: AcademicLevel;
  description: string;
  sizeLabel: string;
  downloads: number;
  updatedAt: string;
};

export type Lesson = {
  id: string;
  title: string;
  duration: string;
};

export type Course = {
  id: string;
  title: string;
  subject: string;
  level: AcademicLevel;
  description: string;
  lessons: Lesson[];
  completedLessonIds: string[];
};

export type PracticeTest = {
  id: string;
  title: string;
  kind: "topic" | "mock";
  level: AcademicLevel;
  subject: string;
  chapter?: string;
  topic?: string;
  description: string;
  durationMin: number;
  difficulty: Difficulty;
  questionIds: string[];
};

export type ExamCategory =
  | "school"
  | "university"
  | "admission"
  | "bcs"
  | "job";

export type ExamStatus = "available" | "upcoming" | "closed";

export type Exam = {
  id: string;
  title: string;
  category: ExamCategory;
  level: AcademicLevel;
  status: ExamStatus;
  startsAt: string;
  durationMin: number;
  totalMarks: number;
  questionCount: number;
  instructions: string;
};

export type AnswerReview = {
  questionId: string;
  selected: number[] | null;
  correctAnswers: number[];
  marks: number;
  maxMarks: number;
};

export type Result = {
  id: string;
  examId: string;
  examTitle: string;
  category: ExamCategory;
  level: AcademicLevel;
  date: string;
  score: number;
  totalMarks: number;
  percent: number;
  rank: number;
  totalStudents: number;
  answers: AnswerReview[];
};

export type PracticeAttempt = {
  id: string;
  testId: string;
  testTitle: string;
  kind: "topic" | "mock";
  subject: string;
  date: string;
  correct: number;
  total: number;
  percent: number;
};

export type NotificationType = "announcement" | "exam" | "message";

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  date: string;
  read: boolean;
};

export type ActivityType =
  | "learning"
  | "exam"
  | "result"
  | "material"
  | "profile"
  | "saved";

export type ActivityItem = {
  id: string;
  title: string;
  description: string;
  type: ActivityType;
  date: string;
};

export type WeakTopic = {
  topic: string;
  accuracy: number;
};

export type SubjectPerformance = {
  subject: string;
  attempts: number;
  accuracy: number;
  averageScore: number;
  trend: number[];
  weakTopics: WeakTopic[];
};

export type NotificationPreferences = {
  examAlerts: boolean;
  announcements: boolean;
  messages: boolean;
  email: boolean;
};

export type StudentProfile = {
  name: string;
  email: string;
  academicLevel: string;
  board: string;
  stream: string;
  institution: string;
  goals: string[];
  interests: string[];
  preferences: NotificationPreferences;
};

export type StudentData = {
  version: number;
  profile: StudentProfile;
  courses: Course[];
  questions: Question[];
  materials: Material[];
  tests: PracticeTest[];
  exams: Exam[];
  results: Result[];
  attempts: PracticeAttempt[];
  notifications: NotificationItem[];
  activities: ActivityItem[];
  performance: SubjectPerformance[];
  bookmarkedQuestionIds: string[];
  bookmarkedMaterialIds: string[];
  registeredExamIds: string[];
};