import { ObjectId } from 'mongodb';
import type { Difficulty, QuestionDocument, QuestionType } from './question.types.js';

export const QUESTION_TYPES = [
  'mcq',
  'single_choice',
  'multiple_choice',
  'true_false',
] as const satisfies readonly QuestionType[];

export const DIFFICULTIES = [
  'easy',
  'medium',
  'hard',
] as const satisfies readonly Difficulty[];

export const QUESTION_STATUSES = [
  'active',
  'inactive',
  'draft',
  'review',
  'published',
  'archived',
] as const;

export const PUBLIC_QUESTION_STATUSES = ['active', 'published'] as const;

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

export type AdminQuestion = PublicQuestion & {
  correctIndexes: number[];
  explanation: string;
  status: QuestionDocument['status'];
  code?: string;
  tags: string[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
};

/**
 * Explicit allowlist projection: answer keys and explanations never appear
 * in public question payloads before an authorised reveal policy applies.
 */
export function toPublicQuestion(document: QuestionDocument): PublicQuestion {
  return {
    id: String(document._id),
    classId: String(document.classId),
    className: document.className,
    subjectId: String(document.subjectId),
    subjectName: document.subjectName,
    chapterId: document.chapterId ? String(document.chapterId) : null,
    chapterName: document.chapterName ?? null,
    type: document.type,
    question: document.question,
    options: [...document.options],
    difficulty: document.difficulty,
    marks: document.marks,
    examSources: Array.isArray(document.examSources)
      ? document.examSources.filter(
          (source): source is string => typeof source === 'string',
        )
      : [],
  };
}

/**
 * Admin-only DTO. Requires the admin RBAC middleware on every caller.
 */
export function toAdminQuestion(document: QuestionDocument): AdminQuestion {
  return {
    ...toPublicQuestion(document),
    correctIndexes: resolveCorrectOptionIndexes(
      document.correctAnswer,
      document.options,
    ),
    explanation: typeof document.explanation === 'string' ? document.explanation : '',
    status: document.status,
    ...(document.code ? { code: document.code } : {}),
    tags: Array.isArray(document.tags) ? [...document.tags] : [],
    ...(document.createdBy ? { createdBy: document.createdBy } : {}),
    ...(document.createdAt
      ? { createdAt: new Date(document.createdAt).toISOString() }
      : {}),
    ...(document.updatedAt
      ? { updatedAt: new Date(document.updatedAt).toISOString() }
      : {}),
  };
}

export function resolveCorrectOptionIndexes(
  correctAnswer: unknown,
  options: string[],
): number[] {
  const indexes = new Set<number>();

  const addValue = (value: unknown) => {
    if (
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value >= 0 &&
      value < options.length
    ) {
      indexes.add(value);
      return;
    }

    if (typeof value === 'string') {
      const trimmed = value.trim();

      if (!trimmed) {
        return;
      }

      const exactIndex = options.findIndex((option) => option === value);

      if (exactIndex >= 0) {
        indexes.add(exactIndex);
        return;
      }

      const trimmedIndex = options.findIndex(
        (option) => option.trim() === trimmed,
      );

      if (trimmedIndex >= 0) {
        indexes.add(trimmedIndex);
      }
    }
  };

  if (Array.isArray(correctAnswer)) {
    correctAnswer.forEach(addValue);
  } else {
    addValue(correctAnswer);
  }

  return [...indexes].sort((a, b) => a - b);
}

export function toObjectId(id: string): ObjectId {
  return new ObjectId(id);
}
