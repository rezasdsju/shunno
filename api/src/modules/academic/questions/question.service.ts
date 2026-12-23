import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { getQuestionsCollection } from './question.model.js';
import {
  DIFFICULTIES,
  PUBLIC_QUESTION_STATUSES,
  QUESTION_TYPES,
  toPublicQuestion,
  toObjectId,
  type PublicQuestion,
} from './question.mapper.js';
import type { QuestionDocument } from './question.types.js';
import { notFoundError } from '../../../shared/errors.js';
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

const questionListQuerySchema = paginationQuerySchema
  .extend({
    classId: z.preprocess(
      emptyStringToUndefined,
      objectIdStringSchema.optional(),
    ),
    subjectId: z.preprocess(
      emptyStringToUndefined,
      objectIdStringSchema.optional(),
    ),
    chapterId: z.preprocess(
      emptyStringToUndefined,
      objectIdStringSchema.optional(),
    ),
    type: z.preprocess(
      emptyStringToUndefined,
      z.enum(QUESTION_TYPES).optional(),
    ),
    difficulty: z.preprocess(
      emptyStringToUndefined,
      z.enum(DIFFICULTIES).optional(),
    ),
    q: optionalQueryStringSchema(100),
  })
  .strict();

export type QuestionListQuery = z.infer<typeof questionListQuerySchema>;

export type QuestionCollection = Pick<
  ReturnType<typeof getQuestionsCollection> extends Promise<infer T>
    ? T
    : never,
  'find' | 'countDocuments' | 'findOne'
>;

export type QuestionServiceDependencies = {
  getCollection?: () => Promise<QuestionCollection>;
};

export function parseQuestionListQuery(
  rawQuery: unknown,
): QuestionListQuery {
  return parseWithSchema(questionListQuerySchema, rawQuery);
}

export function buildQuestionFilter(query: QuestionListQuery) {
  const filter: Record<string, unknown> = {
    status: { $in: [...PUBLIC_QUESTION_STATUSES] },
  };

  if (query.classId) {
    filter.classId = toObjectId(query.classId);
  }

  if (query.subjectId) {
    filter.subjectId = toObjectId(query.subjectId);
  }

  if (query.chapterId) {
    filter.chapterId = toObjectId(query.chapterId);
  }

  if (query.type) {
    filter.type = query.type;
  }

  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }

  if (query.q) {
    filter.question = new RegExp(escapeRegExp(query.q), 'i');
  }

  return filter;
}

export async function listPublicQuestions(
  rawQuery: unknown,
  dependencies: QuestionServiceDependencies = {},
): Promise<PaginatedResponse<PublicQuestion>> {
  const query = parseQuestionListQuery(rawQuery);
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = await getCollection();
  const filter = buildQuestionFilter(query);

  const [documents, total] = await Promise.all([
    collection
      .find(filter, { projection: { correctAnswer: 0, explanation: 0 } })
      .sort({ question: 1, _id: 1 })
      .skip(paginationSkip(query.page, query.limit))
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return {
    data: documents.map((document) =>
      toPublicQuestion(document as QuestionDocument),
    ),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getPublicQuestionById(
  rawId: unknown,
  dependencies: QuestionServiceDependencies = {},
): Promise<PublicQuestion> {
  const id = parseWithSchema(objectIdStringSchema, rawId);
  const getCollection = dependencies.getCollection ?? getQuestionsCollection;
  const collection = await getCollection();

  const document = await collection.findOne(
    {
      _id: new ObjectId(id),
      status: { $in: [...PUBLIC_QUESTION_STATUSES] },
    },
    { projection: { correctAnswer: 0, explanation: 0 } },
  );

  if (!document) {
    throw notFoundError('Question not found.');
  }

  return toPublicQuestion(document as QuestionDocument);
}
