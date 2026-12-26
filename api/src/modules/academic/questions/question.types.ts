import type { ObjectId } from 'mongodb';

export type QuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'mcq';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type QuestionStatus =
  | 'active'
  | 'inactive'
  | 'draft'
  | 'review'
  | 'published'
  | 'archived';

export interface QuestionDocument {
  _id?: ObjectId;

  classId: ObjectId | string;
  className: string;

  subjectId: ObjectId | string;
  subjectName: string;

  chapterId: ObjectId | string | null;
  chapterName: string | null;

  type: QuestionType;
  question: string;
  options: string[];

  /** Stored for scoring only; must never be returned by public endpoints. */
  correctAnswer?: unknown;
  /** May reveal the answer; returned only by authorised review policies. */
  explanation?: string;

  difficulty: Difficulty;
  marks: number;
  status: QuestionStatus;

  /** Optional authoring metadata used by admin CRUD and duplicate checks. */
  code?: string;
  tags?: string[];
  /** Optional exam names/years this question appeared in, e.g. "DU(C) 12-13". */
  examSources?: string[];
  dedupeKey?: string;
  createdBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type IQuestion = QuestionDocument;
