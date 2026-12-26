import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getChaptersCollection } from '../chapters/chapter.model.js';
import { getClassesCollection } from '../classes/class.model.js';
import { getSubjectsCollection } from '../subjects/subject.model.js';
import { AppError, notFoundError, validationError } from '../../../shared/errors.js';
import {
  buildPaginationMeta,
  paginationQuerySchema,
  paginationSkip,
  type PaginatedResponse,
} from '../../../shared/pagination.js';
import {
  emptyStringToUndefined,
  escapeRegExp,
  objectIdStringSchema,
  optionalQueryStringSchema,
  parseWithSchema,
} from '../../../shared/validation.js';
import { getQuestionsCollection } from './question.model.js';
import {
  DIFFICULTIES,
  QUESTION_STATUSES,
  QUESTION_TYPES,
  resolveCorrectOptionIndexes,
  toAdminQuestion,
  toObjectId,
  type AdminQuestion,
} from './question.mapper.js';
import type { QuestionDocument, QuestionType } from './question.types.js';

const adminQuestionListQuerySchema = paginationQuerySchema
  .extend({
    classId: z.preprocess(emptyStringToUndefined, objectIdStringSchema.optional()),
    subjectId: z.preprocess(emptyStringToUndefined, objectIdStringSchema.optional()),
    chapterId: z.preprocess(emptyStringToUndefined, objectIdStringSchema.optional()),
    status: z.preprocess(
      emptyStringToUndefined,
      z.enum(QUESTION_STATUSES).optional(),
    ),
    type: z.preprocess(emptyStringToUndefined, z.enum(QUESTION_TYPES).optional()),
    difficulty: z.preprocess(
      emptyStringToUndefined,
      z.enum(DIFFICULTIES).optional(),
    ),
    q: optionalQueryStringSchema(100),
  })
  .strict();

export type AdminQuestionListQuery = z.infer<typeof adminQuestionListQuerySchema>;

const optionTextSchema = z.string().trim().min(1).max(500);

export const adminQuestionInputSchema = z
  .object({
    classId: objectIdStringSchema,
    subjectId: objectIdStringSchema,
    chapterId: z.preprocess(
      (value) =>
        typeof value === 'string' && value.trim() === '' ? null : value,
      z.union([objectIdStringSchema, z.null()]).optional(),
    ),
    type: z.preprocess(
      emptyStringToUndefined,
      z.enum(QUESTION_TYPES).default('mcq'),
    ),
    question: z.string().trim().min(5).max(3000),
    options: z.array(optionTextSchema).min(2).max(6),
    correctIndexes: z
      .array(z.number().int().min(0).max(5))
      .min(1)
      .max(6),
    explanation: z.string().trim().min(10).max(5000),
    difficulty: z.enum(DIFFICULTIES).default('medium'),
    marks: z.coerce.number().int().min(1).max(100).default(1),
    status: z.enum(QUESTION_STATUSES).optional(),
    code: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().max(60).optional(),
    ),
    tags: z
      .array(z.string().trim().min(1).max(40))
      .max(20)
      .optional()
      .default([]),
    examSources: z
      .array(z.string().trim().min(1).max(120))
      .max(50)
      .optional()
      .default([]),
  })
  .strict();

export type AdminQuestionInput = z.infer<typeof adminQuestionInputSchema>;

type AdminQuestionCollection = {
  find(
    filter: Record<string, unknown>,
    options?: Record<string, unknown>,
  ): {
    sort(sort: Record<string, 1 | -1>): {
      skip(count: number): {
        limit(count: number): { toArray(): Promise<QuestionDocument[]> };
      };
    };
  };
  countDocuments(filter: Record<string, unknown>): Promise<number>;
  findOne(filter: Record<string, unknown>): Promise<QuestionDocument | null>;
  insertOne(document: Record<string, unknown>): Promise<unknown>;
  updateOne(
    filter: Record<string, unknown>,
    update: Record<string, unknown>,
  ): Promise<{ matchedCount?: number; modifiedCount?: number }>;
  deleteOne(filter: Record<string, unknown>): Promise<{ deletedCount?: number }>;
};

type AcademicResolvers = {
  getClasses: () => Promise<{
    findOne(filter: Record<string, unknown>): Promise<Record<string, unknown> | null>;
  }>;
  getSubjects: () => Promise<{
    findOne(filter: Record<string, unknown>): Promise<Record<string, unknown> | null>;
  }>;
  getChapters: () => Promise<{
    findOne(filter: Record<string, unknown>): Promise<Record<string, unknown> | null>;
  }>;
};

export type AdminQuestionDependencies = {
  getCollection?: () => Promise<AdminQuestionCollection>;
  academics?: AcademicResolvers;
  now?: () => Date;
};

function defaultAcademics(): AcademicResolvers {
  return {
    getClasses: async () => {
      const collection = await getClassesCollection();
      return {
        findOne: (filter) =>
          collection.findOne(filter as never) as Promise<Record<string, unknown> | null>,
      };
    },
    getSubjects: async () => {
      const collection = await getSubjectsCollection();
      return {
        findOne: (filter) =>
          collection.findOne(filter as never) as Promise<Record<string, unknown> | null>,
      };
    },
    getChapters: async () => {
      const collection = await getChaptersCollection();
      return {
        findOne: (filter) =>
          collection.findOne(filter as never) as Promise<Record<string, unknown> | null>,
      };
    },
  };
}

export function buildAdminQuestionFilter(query: AdminQuestionListQuery) {
  const filter: Record<string, unknown> = {};

  if (query.classId) {
    filter.classId = toObjectId(query.classId);
  }
  if (query.subjectId) {
    filter.subjectId = toObjectId(query.subjectId);
  }
  if (query.chapterId) {
    filter.chapterId = toObjectId(query.chapterId);
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.type) {
    filter.type = query.type;
  }
  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }
  if (query.q) {
    filter.$or = [
      { question: new RegExp(escapeRegExp(query.q), 'i') },
      { code: new RegExp(escapeRegExp(query.q), 'i') },
      { tags: new RegExp(escapeRegExp(query.q), 'i') },
    ];
  }

  return filter;
}

export function normalizeQuestionText(value: string): string {
  return value
    .normalize('NFKC')
    .toLocaleLowerCase('en')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N} ]+/gu, '')
    .trim();
}

export function buildQuestionDedupeKey(question: string): string {
  return createHash('sha256').update(normalizeQuestionText(question)).digest('hex');
}

function validateAnswerShape(input: AdminQuestionInput): QuestionType {
  const normalizedOptions = input.options.map((option) => option.trim());
  const uniqueOptions = new Set(normalizedOptions.map((option) => option.toLowerCase()));

  if (uniqueOptions.size !== normalizedOptions.length) {
    throw validationError([
      { path: 'options', message: 'Options must be distinct.' },
    ]);
  }

  const uniqueCorrect = new Set(input.correctIndexes);
  if (uniqueCorrect.size !== input.correctIndexes.length) {
    throw validationError([
      { path: 'correctIndexes', message: 'Correct answers must be distinct.' },
    ]);
  }

  const errors = input.correctIndexes
    .filter((index) => index < 0 || index >= normalizedOptions.length)
    .map(() => ({
      path: 'correctIndexes',
      message: 'Correct answer index is out of range.',
    }));

  if (errors.length > 0) {
    throw validationError(errors);
  }

  if (input.type === 'multiple_choice') {
    if (normalizedOptions.length < 2) {
      throw validationError([
        { path: 'options', message: 'Add at least two options.' },
      ]);
    }
  } else if (input.type === 'true_false') {
    if (normalizedOptions.length !== 2) {
      throw validationError([
        { path: 'options', message: 'True/false questions need exactly two options.' },
      ]);
    }
    if (input.correctIndexes.length !== 1) {
      throw validationError([
        { path: 'correctIndexes', message: 'Select exactly one correct answer.' },
      ]);
    }
  } else {
    if (normalizedOptions.length !== 4) {
      throw validationError([
        { path: 'options', message: 'Multiple choice questions need exactly four options.' },
      ]);
    }
    if (input.correctIndexes.length !== 1) {
      throw validationError([
        { path: 'correctIndexes', message: 'Select exactly one correct answer.' },
      ]);
    }
  }

  return input.type;
}

async function resolveAcademicContext(
  input: Pick<AdminQuestionInput, 'classId' | 'subjectId' | 'chapterId'>,
  dependencies: AdminQuestionDependencies,
) {
  const academics = dependencies.academics ?? defaultAcademics();
  const classId = new ObjectId(input.classId);
  const subjectId = new ObjectId(input.subjectId);
  const chapterId = input.chapterId ? new ObjectId(input.chapterId) : null;
  const [classDoc, subjectDoc, chapterDoc] = await Promise.all([
    (await academics.getClasses()).findOne({ _id: classId }),
    (await academics.getSubjects()).findOne({ _id: subjectId }),
    chapterId
      ? (await academics.getChapters()).findOne({ _id: chapterId })
      : Promise.resolve(null),
  ]);

  if (!classDoc) {
    throw validationError([{ path: 'classId', message: 'Class not found.' }]);
  }
  if (!subjectDoc) {
    throw validationError([{ path: 'subjectId', message: 'Subject not found.' }]);
  }
  if (chapterId && !chapterDoc) {
    throw validationError([{ path: 'chapterId', message: 'Chapter not found.' }]);
  }
  if (String(subjectDoc.classId) !== input.classId) {
    throw validationError([
      { path: 'subjectId', message: 'Subject does not belong to the selected class.' },
    ]);
  }
  if (chapterDoc && String(chapterDoc.subjectId) !== input.subjectId) {
    throw validationError([
      { path: 'chapterId', message: 'Chapter does not belong to the selected subject.' },
    ]);
  }

  return {
    classId,
    className: String(classDoc.name),
    subjectId,
    subjectName: String(subjectDoc.name),
    chapterId,
    chapterName: chapterDoc ? String(chapterDoc.name) : null,
  };
}

function toStoredCorrectAnswer(options: string[], correctIndexes: number[], type: QuestionType) {
  const values = correctIndexes
    .slice()
    .sort((a, b) => a - b)
    .map((index) => options[index]!);

  return type === 'multiple_choice' ? values : values[0]!;
}

function parseAdminQuestionInput(rawInput: unknown): AdminQuestionInput {
  const input = parseWithSchema(adminQuestionInputSchema, rawInput);
  validateAnswerShape(input);
  return input;
}

export async function listAdminQuestions(
  rawQuery: unknown,
  dependencies: AdminQuestionDependencies = {},
): Promise<PaginatedResponse<AdminQuestion>> {
  const query = parseWithSchema(adminQuestionListQuerySchema, rawQuery);
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = (await getCollection()) as unknown as AdminQuestionCollection;
  const filter = buildAdminQuestionFilter(query);

  const [documents, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .skip(paginationSkip(query.page, query.limit))
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    data: documents.map(toAdminQuestion),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getAdminQuestionById(
  rawId: unknown,
  dependencies: AdminQuestionDependencies = {},
): Promise<AdminQuestion> {
  const id = parseWithSchema(objectIdStringSchema, rawId);
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = (await getCollection()) as unknown as AdminQuestionCollection;
  const document = await collection.findOne({ _id: new ObjectId(id) });

  if (!document) {
    throw notFoundError('Question not found.');
  }

  return toAdminQuestion(document);
}

async function ensureUniqueQuestion(
  collection: AdminQuestionCollection,
  dedupeKey: string,
  excludingId?: ObjectId,
) {
  const filter: Record<string, unknown> = { dedupeKey };
  if (excludingId) {
    filter._id = { $ne: excludingId };
  }
  const duplicate = await collection.findOne(filter);
  if (duplicate) {
    throw new AppError(
      409,
      'DUPLICATE_QUESTION',
      'An identical question already exists in the question bank.',
    );
  }
}

export async function createAdminQuestion(
  rawInput: unknown,
  actor: { userId: string },
  dependencies: AdminQuestionDependencies = {},
): Promise<AdminQuestion> {
  const input = parseAdminQuestionInput(rawInput);
  const academic = await resolveAcademicContext(input, dependencies);
  const dedupeKey = buildQuestionDedupeKey(input.question);
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = (await getCollection()) as unknown as AdminQuestionCollection;
  const now = dependencies.now?.() ?? new Date();
  const options = input.options.map((option) => option.trim());
  const correctAnswer = toStoredCorrectAnswer(options, input.correctIndexes, input.type);

  await ensureUniqueQuestion(collection, dedupeKey);

  const document: Omit<QuestionDocument, '_id'> & { _id: ObjectId } = {
    _id: new ObjectId(),
    ...academic,
    type: input.type,
    question: input.question,
    options,
    correctAnswer,
    explanation: input.explanation,
    difficulty: input.difficulty,
    marks: input.marks,
    status: input.status ?? 'published',
    dedupeKey,
    tags: input.tags,
    ...(input.examSources.length > 0
      ? { examSources: input.examSources }
      : {}),
    ...(input.code ? { code: input.code } : {}),
    createdBy: actor.userId,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await collection.insertOne(document);
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === 11000
    ) {
      throw new AppError(
        409,
        'DUPLICATE_QUESTION',
        'An identical question already exists in the question bank.',
      );
    }
    throw error;
  }

  return toAdminQuestion(document as QuestionDocument);
}

export async function updateAdminQuestion(
  rawId: unknown,
  rawInput: unknown,
  _actor: { userId: string },
  dependencies: AdminQuestionDependencies = {},
): Promise<AdminQuestion> {
  const id = parseWithSchema(objectIdStringSchema, rawId);
  const input = parseAdminQuestionInput(rawInput);
  const academic = await resolveAcademicContext(input, dependencies);
  const dedupeKey = buildQuestionDedupeKey(input.question);
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = (await getCollection()) as unknown as AdminQuestionCollection;
  const now = dependencies.now?.() ?? new Date();
  const options = input.options.map((option) => option.trim());
  const correctAnswer = toStoredCorrectAnswer(options, input.correctIndexes, input.type);

  await ensureUniqueQuestion(collection, dedupeKey, new ObjectId(id));

  const updateSet: Record<string, unknown> = {
    ...academic,
    type: input.type,
    question: input.question,
    options,
    correctAnswer,
    explanation: input.explanation,
    difficulty: input.difficulty,
    marks: input.marks,
    ...(input.status ? { status: input.status } : {}),
    dedupeKey,
    tags: input.tags,
    ...(input.examSources.length > 0
      ? { examSources: input.examSources }
      : {}),
    ...(input.code ? { code: input.code } : {}),
    updatedAt: now,
  };
  const update: Record<string, unknown> = { $set: updateSet };
  if (input.examSources.length === 0) {
    update.$unset = { examSources: '' };
  }

  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    update,
  );

  if (!result.matchedCount) {
    throw notFoundError('Question not found.');
  }

  const updated = await collection.findOne({ _id: new ObjectId(id) });
  if (!updated) {
    throw notFoundError('Question not found.');
  }

  return toAdminQuestion(updated);
}

export async function deleteAdminQuestion(
  rawId: unknown,
  dependencies: AdminQuestionDependencies = {},
): Promise<{ id: string; deleted: true }> {
  const id = parseWithSchema(objectIdStringSchema, rawId);
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = (await getCollection()) as unknown as AdminQuestionCollection;
  const result = await collection.deleteOne({ _id: new ObjectId(id) });

  if (!result.deletedCount) {
    throw notFoundError('Question not found.');
  }

  return { id, deleted: true };
}

export function resolveIndexesFromDocument(document: QuestionDocument): number[] {
  return resolveCorrectOptionIndexes(document.correctAnswer, document.options);
}
