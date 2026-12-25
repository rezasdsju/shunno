import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getQuestionsCollection } from '../academic/questions/question.model.js';
import {
  PUBLIC_QUESTION_STATUSES,
  resolveCorrectOptionIndexes,
  toPublicQuestion,
  type PublicQuestion,
} from '../academic/questions/question.mapper.js';
import type { QuestionDocument } from '../academic/questions/question.types.js';
import { notFoundError, validationError } from '../../shared/errors.js';
import {
  emptyStringToUndefined,
  objectIdStringSchema,
  parseWithSchema,
} from '../../shared/validation.js';

const MAX_PRACTICE_PAGE_SIZE = 10;
const MAX_EXCLUDED_IDS = 200;

const practiceQuestionsQuerySchema = z
  .object({
    subjectId: z.preprocess(emptyStringToUndefined, objectIdStringSchema.optional()),
    chapterId: z.preprocess(emptyStringToUndefined, objectIdStringSchema.optional()),
    classId: z.preprocess(emptyStringToUndefined, objectIdStringSchema.optional()),
    limit: z.preprocess(
      emptyStringToUndefined,
      z.coerce.number().int().min(1).max(MAX_PRACTICE_PAGE_SIZE).default(MAX_PRACTICE_PAGE_SIZE),
    ),
    exclude: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().max(6000).optional(),
    ),
  })
  .strict();

const practiceAnswerBodySchema = z
  .object({
    selectedIndexes: z.array(z.number().int().min(0).max(50)).min(1).max(10),
  })
  .strict();

type PracticeCollection = {
  find(filter: Record<string, unknown>): { toArray(): Promise<QuestionDocument[]> };
  findOne(filter: Record<string, unknown>): Promise<QuestionDocument | null>;
};

export type PracticeDependencies = {
  getCollection?: () => Promise<PracticeCollection>;
  random?: () => number;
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

export type PracticeQuestionPage = {
  questions: PublicQuestion[];
  meta: {
    subjectId?: string;
    chapterId?: string;
    limit: number;
    available: number;
    remaining: number;
    hasMore: boolean;
  };
};

export type PracticeAnswerReview = {
  questionId: string;
  selectedIndexes: number[];
  correctIndexes: number[];
  correct: boolean;
  explanation?: string;
};

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = copy[index]!;
    copy[index] = copy[swapIndex]!;
    copy[swapIndex] = current;
  }
  return copy;
}

function isAnswerable(document: QuestionDocument): boolean {
  return (
    resolveCorrectOptionIndexes(document.correctAnswer, document.options).length > 0
  );
}

function sortByName<T extends { name: string }>(items: T[]): T[] {
  return items.sort((a, b) => a.name.localeCompare(b.name));
}

export async function listPracticeOptions(
  dependencies: PracticeDependencies = {},
): Promise<PracticeOptions> {
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = (await getCollection()) as unknown as PracticeCollection;
  const documents = await collection.find({
    status: { $in: [...PUBLIC_QUESTION_STATUSES] },
  }).toArray();

  const subjects = new Map<string, PracticeSubjectOption>();
  const chapters = new Map<string, PracticeChapterOption>();

  for (const document of documents) {
    if (!isAnswerable(document)) {
      continue;
    }

    const subjectId = String(document.subjectId);
    const chapterId = document.chapterId ? String(document.chapterId) : null;
    const subject = subjects.get(subjectId);
    if (subject) {
      subject.questionCount += 1;
    } else {
      subjects.set(subjectId, {
        id: subjectId,
        name: document.subjectName,
        classId: String(document.classId),
        className: document.className,
        questionCount: 1,
      });
    }

    if (!chapterId || !document.chapterName) {
      continue;
    }

    const chapter = chapters.get(chapterId);
    if (chapter) {
      chapter.questionCount += 1;
    } else {
      chapters.set(chapterId, {
        id: chapterId,
        name: document.chapterName,
        subjectId,
        subjectName: document.subjectName,
        questionCount: 1,
      });
    }
  }

  return {
    subjects: sortByName([...subjects.values()]),
    chapters: sortByName([...chapters.values()]),
  };
}

export async function getPracticeQuestions(
  rawQuery: unknown,
  dependencies: PracticeDependencies = {},
): Promise<PracticeQuestionPage> {
  const query = parseWithSchema(practiceQuestionsQuerySchema, rawQuery);

  if (!query.subjectId && !query.chapterId) {
    throw validationError([
      { path: 'subjectId', message: 'Select a subject or chapter to practice.' },
    ]);
  }

  const excludedIds: ObjectId[] = [];
  if (query.exclude) {
    const rawIds = query.exclude.split(',').map((value) => value.trim()).filter(Boolean);
    if (rawIds.length > MAX_EXCLUDED_IDS) {
      throw validationError([
        { path: 'exclude', message: `At most ${MAX_EXCLUDED_IDS} questions can be excluded.` },
      ]);
    }
    for (const rawId of rawIds) {
      const parsed = objectIdStringSchema.safeParse(rawId);
      if (!parsed.success) {
        throw validationError([
          { path: 'exclude', message: 'Excluded question ids must be valid identifiers.' },
        ]);
      }
      excludedIds.push(new ObjectId(parsed.data));
    }
  }

  const filter: Record<string, unknown> = {
    status: { $in: [...PUBLIC_QUESTION_STATUSES] },
  };
  if (query.subjectId) {
    filter.subjectId = new ObjectId(query.subjectId);
  }
  if (query.chapterId) {
    filter.chapterId = new ObjectId(query.chapterId);
  }
  if (query.classId) {
    filter.classId = new ObjectId(query.classId);
  }

  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = (await getCollection()) as unknown as PracticeCollection;
  const documents = await collection.find(filter).toArray();
  const answerable = documents.filter(isAnswerable);
  const excludedSet = new Set(excludedIds.map((id) => String(id)));
  const remainingCandidates = answerable.filter(
    (document) => !excludedSet.has(String(document._id)),
  );

  const random = dependencies.random ?? Math.random;
  const selected = shuffle(remainingCandidates, random).slice(0, query.limit);

  return {
    questions: selected.map((document) =>
      toPublicQuestion(document as QuestionDocument & { _id: ObjectId }),
    ),
    meta: {
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
      ...(query.chapterId ? { chapterId: query.chapterId } : {}),
      limit: query.limit,
      available: answerable.length,
      remaining: Math.max(0, remainingCandidates.length - selected.length),
      hasMore: remainingCandidates.length > selected.length,
    },
  };
}

export async function reviewPracticeAnswer(
  rawQuestionId: unknown,
  rawBody: unknown,
  dependencies: PracticeDependencies = {},
): Promise<PracticeAnswerReview> {
  const questionId = parseWithSchema(objectIdStringSchema, rawQuestionId);
  const input = parseWithSchema(practiceAnswerBodySchema, rawBody);
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = (await getCollection()) as unknown as PracticeCollection;
  const document = await collection.findOne({
    _id: new ObjectId(questionId),
    status: { $in: [...PUBLIC_QUESTION_STATUSES] },
  });

  if (!document) {
    throw notFoundError('Question not found.');
  }

  const selectedIndexes = [...new Set(input.selectedIndexes)].sort((a, b) => a - b);
  if (selectedIndexes.some((index) => index >= document.options.length)) {
    throw validationError([
      { path: 'selectedIndexes', message: 'Selected option is out of range.' },
    ]);
  }

  const correctIndexes = resolveCorrectOptionIndexes(
    document.correctAnswer,
    document.options,
  );
  const correct =
    correctIndexes.length > 0 &&
    selectedIndexes.length === correctIndexes.length &&
    selectedIndexes.every((value, index) => value === correctIndexes[index]);
  const explanation =
    typeof document.explanation === 'string' && document.explanation.trim()
      ? document.explanation.trim()
      : undefined;

  return {
    questionId: String(document._id),
    selectedIndexes,
    correctIndexes,
    correct,
    ...(explanation ? { explanation } : {}),
  };
}
