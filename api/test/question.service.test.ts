import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import { AppError } from '../src/shared/errors.js';
import {
  buildQuestionFilter,
  getPublicQuestionById,
  listPublicQuestions,
  parseQuestionListQuery,
  type QuestionCollection,
} from '../src/modules/academic/questions/question.service.js';
import { toPublicQuestion } from '../src/modules/academic/questions/question.mapper.js';
import type {
  Difficulty,
  QuestionDocument,
  QuestionType,
} from '../src/modules/academic/questions/question.types.js';

function createQuestion(
  overrides: Partial<QuestionDocument> = {},
): QuestionDocument & { _id: ObjectId } {
  const classId = new ObjectId();
  const subjectId = new ObjectId();
  const chapterId = new ObjectId();

  return {
    _id: new ObjectId(),
    classId,
    className: 'Class 10',
    subjectId,
    subjectName: 'Physics',
    chapterId,
    chapterName: 'Motion',
    type: 'mcq' as QuestionType,
    question: 'What is speed?',
    options: ['Distance/time', 'Time/distance'],
    correctAnswer: 'Distance/time',
    explanation: 'Speed is distance divided by time.',
    difficulty: 'easy' as Difficulty,
    marks: 1,
    status: 'active',
    ...overrides,
  };
}

function createFakeCollection(options: {
  documents?: QuestionDocument[];
  total?: number;
  findOneResult?: QuestionDocument | null;
} = {}) {
  const calls: {
    findFilter?: Record<string, unknown>;
    findOptions?: Record<string, unknown>;
    sort?: Record<string, unknown>;
    skip?: number;
    limit?: number;
    countFilter?: Record<string, unknown>;
    findOneFilter?: Record<string, unknown>;
  } = {};

  const documents = options.documents ?? [];
  const collection = {
    find(filter: Record<string, unknown>, findOptions: Record<string, unknown>) {
      calls.findFilter = filter;
      calls.findOptions = findOptions;
      const cursor = {
        sort(sort: Record<string, unknown>) {
          calls.sort = sort;
          return cursor;
        },
        skip(skip: number) {
          calls.skip = skip;
          return cursor;
        },
        limit(limit: number) {
          calls.limit = limit;
          return cursor;
        },
        async toArray() {
          return documents;
        },
      };
      return cursor;
    },
    async countDocuments(filter: Record<string, unknown>) {
      calls.countFilter = filter;
      return options.total ?? documents.length;
    },
    async findOne(filter: Record<string, unknown>) {
      calls.findOneFilter = filter;
      return options.findOneResult ?? null;
    },
  };

  return {
    calls,
    collection: collection as unknown as QuestionCollection,
  };
}

describe('public question projection', () => {
  it('never returns answer keys or explanations', () => {
    const document = createQuestion();
    const publicQuestion = toPublicQuestion(document);

    assert.equal('correctAnswer' in publicQuestion, false);
    assert.equal('explanation' in publicQuestion, false);
    assert.equal('status' in publicQuestion, false);
    assert.deepEqual(Object.keys(publicQuestion).sort(), [
      'chapterId',
      'chapterName',
      'classId',
      'className',
      'difficulty',
      'examSources',
      'id',
      'marks',
      'options',
      'question',
      'subjectId',
      'subjectName',
      'type',
    ]);
    assert.deepEqual(publicQuestion.examSources, []);
    assert.notEqual(publicQuestion.options, document.options);
  });

  it('returns stored exam sources and defaults legacy documents to an empty list', () => {
    const withSources = toPublicQuestion(
      createQuestion({
        examSources: ['DU(C) 12-13', 'এনবিয়ারের এর সহকারি রাজস্ব কর্মকর্তা'],
      }),
    );
    assert.deepEqual(withSources.examSources, [
      'DU(C) 12-13',
      'এনবিয়ারের এর সহকারি রাজস্ব কর্মকর্তা',
    ]);

    const legacy = toPublicQuestion(createQuestion());
    assert.deepEqual(legacy.examSources, []);
  });
});

describe('question query parsing and filtering', () => {
  it('only includes public statuses and converts identifiers', () => {
    const subjectId = new ObjectId().toHexString();
    const query = parseQuestionListQuery({
      page: '2',
      limit: '5',
      subjectId,
      difficulty: 'hard',
    });
    const filter = buildQuestionFilter(query);

    assert.deepEqual(filter.status, { $in: ['active', 'published'] });
    assert.ok(filter.subjectId instanceof ObjectId);
    assert.equal(String(filter.subjectId), subjectId);
    assert.equal(filter.difficulty, 'hard');
  });

  it('escapes search input before building a regular expression', () => {
    const query = parseQuestionListQuery({ q: 'C++ (basic)' });
    const filter = buildQuestionFilter(query);
    const pattern = filter.question as RegExp;

    assert.ok(pattern instanceof RegExp);
    assert.equal(pattern.test('C++ (basic)'), true);
    assert.equal(pattern.test('C basic'), false);
  });

  it('normalizes empty filter values and rejects unknown parameters', () => {
    const query = parseQuestionListQuery({ q: '', difficulty: '' });

    assert.equal(query.q, undefined);
    assert.equal(query.difficulty, undefined);
    assert.throws(
      () => parseQuestionListQuery({ subject: 'typo' }),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });

  it('rejects out-of-range pagination values', () => {
    assert.throws(
      () => parseQuestionListQuery({ page: '0' }),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
    assert.throws(
      () => parseQuestionListQuery({ limit: '101' }),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });
});

describe('listPublicQuestions', () => {
  it('paginates, applies projection and strips sensitive fields', async () => {
    const document = createQuestion();
    const fake = createFakeCollection({ documents: [document], total: 12 });

    const result = await listPublicQuestions(
      { subjectId: String(document.subjectId), page: '2', limit: '5' },
      { getCollection: async () => fake.collection },
    );

    assert.equal(result.data.length, 1);
    assert.equal('correctAnswer' in result.data[0]!, false);
    assert.equal('explanation' in result.data[0]!, false);
    assert.deepEqual(result.meta, {
      page: 2,
      limit: 5,
      total: 12,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
    assert.deepEqual(fake.calls.findOptions, {
      projection: { correctAnswer: 0, explanation: 0 },
    });
    assert.deepEqual(fake.calls.sort, { question: 1, _id: 1 });
    assert.equal(fake.calls.skip, 5);
    assert.equal(fake.calls.limit, 5);
    assert.deepEqual(fake.calls.findFilter, fake.calls.countFilter);
  });
});

describe('getPublicQuestionById', () => {
  it('returns a sanitized published question', async () => {
    const document = createQuestion();
    const fake = createFakeCollection({ findOneResult: document });

    const result = await getPublicQuestionById(String(document._id), {
      getCollection: async () => fake.collection,
    });

    assert.equal(result.id, String(document._id));
    assert.equal('correctAnswer' in result, false);
    assert.equal('explanation' in result, false);
    assert.ok(fake.calls.findOneFilter?._id instanceof ObjectId);
    assert.deepEqual(fake.calls.findOneFilter?.status, {
      $in: ['active', 'published'],
    });
  });

  it('returns not found for missing questions and rejects invalid IDs', async () => {
    const fake = createFakeCollection({ findOneResult: null });

    await assert.rejects(
      getPublicQuestionById(new ObjectId().toHexString(), {
        getCollection: async () => fake.collection,
      }),
      (error: unknown) =>
        error instanceof AppError && error.code === 'NOT_FOUND',
    );

    await assert.rejects(
      getPublicQuestionById('not-an-id', {
        getCollection: async () => fake.collection,
      }),
      (error: unknown) =>
        error instanceof AppError && error.code === 'VALIDATION_ERROR',
    );
  });
});
