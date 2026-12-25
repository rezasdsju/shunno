import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ObjectId } from 'mongodb';
import type { QuestionDocument } from '../src/modules/academic/questions/question.types.js';
import type { InstantExamSessionDocument } from '../src/modules/examinations/instant-exam.model.js';
import {
  createInstantExam,
  getInstantExamSession,
  listInstantExamOptions,
  submitInstantExam,
} from '../src/modules/examinations/instant-exam.service.js';
import { AppError } from '../src/shared/errors.js';

const SUBJECT_A = new ObjectId('507f1f77bcf86cd799439011');
const SUBJECT_B = new ObjectId('507f1f77bcf86cd799439012');
const CHAPTER_1 = new ObjectId('507f1f77bcf86cd799439021');
const CHAPTER_2 = new ObjectId('507f1f77bcf86cd799439022');
const CHAPTER_3 = new ObjectId('507f1f77bcf86cd799439023');

function createQuestion(
  index: number,
  overrides: Partial<QuestionDocument> = {},
): QuestionDocument {
  return {
    _id: new ObjectId(),
    classId: new ObjectId('507f1f77bcf86cd799439031'),
    className: 'Class 10',
    subjectId: SUBJECT_A,
    subjectName: 'Physics',
    chapterId: CHAPTER_1,
    chapterName: 'Motion',
    type: 'mcq',
    question: `Question ${index}?`,
    options: ['A', 'B', 'C', 'D'],
    correctAnswer: 'B',
    explanation: `Explanation ${index}`,
    difficulty: 'easy',
    marks: 1,
    status: 'active',
    ...overrides,
  };
}

function createFakeExamStore(initialQuestions: QuestionDocument[]) {
  const sessions = new Map<string, InstantExamSessionDocument>();
  let findFilter: Record<string, unknown> | undefined;

  const questions = {
    find(filter: Record<string, unknown>) {
      findFilter = filter;
      return {
        async toArray() {
          const statusFilter = filter.status as { $in?: string[] } | undefined;
          const subjectId = filter.subjectId;
          const chapterIdFilter = filter.chapterId as
            | { $in?: ObjectId[] }
            | undefined;

          return initialQuestions.filter((question) => {
            if (
              statusFilter?.$in &&
              !statusFilter.$in.includes(question.status)
            ) {
              return false;
            }
            if (subjectId && String(question.subjectId) !== String(subjectId)) {
              return false;
            }
            if (
              chapterIdFilter?.$in &&
              !chapterIdFilter.$in.some(
                (id) => String(id) === String(question.chapterId),
              )
            ) {
              return false;
            }
            return true;
          });
        },
      };
    },
  };

  const sessionCollection = {
    async insertOne(document: InstantExamSessionDocument) {
      sessions.set(String(document._id), document);
      return { acknowledged: true };
    },
    async findOne(filter: Record<string, unknown>) {
      const document = sessions.get(String(filter._id));
      if (!document) {
        return null;
      }
      return {
        ...document,
        questions: document.questions.map((question) => ({
          ...question,
          options: [...question.options],
        })),
        answerKey: document.answerKey.map((entry) => ({
          ...entry,
          correctIndexes: [...entry.correctIndexes],
        })),
        ...(document.result
          ? {
              result: {
                ...document.result,
                answers: document.result.answers.map((answer) => ({
                  ...answer,
                  selectedIndexes: [...answer.selectedIndexes],
                  correctIndexes: [...answer.correctIndexes],
                })),
              },
            }
          : {}),
      };
    },
    async updateOne(
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
    ) {
      const document = sessions.get(String(filter._id));
      if (!document) {
        return { modifiedCount: 0 };
      }
      const set = (update.$set ?? {}) as Partial<InstantExamSessionDocument>;
      sessions.set(String(filter._id), { ...document, ...set });
      return { modifiedCount: 1 };
    },
  };

  return {
    sessions,
    sessionCollection,
    questionCollection: questions,
    getFindFilter: () => findFilter,
  };
}

function createDependencies(store: ReturnType<typeof createFakeExamStore>) {
  return {
    getQuestions: async () => store.questionCollection,
    getSessions: async () => store.sessionCollection,
  };
}

describe('instant exam creation', () => {
  it('selects questions for a subject and defaults to one minute per question', async () => {
    const questions = [1, 2, 3, 4, 5].map((index) => createQuestion(index));
    const store = createFakeExamStore(questions);
    const now = new Date('2026-12-23T09:00:00.000Z');
    const created = await createInstantExam(
      {
        scope: { type: 'subject', subjectId: SUBJECT_A.toHexString() },
        questionCount: 3,
      },
      {
        ...createDependencies(store),
        now: () => now,
        random: () => 0,
      },
    );

    assert.equal(created.status, 'active');
    assert.equal(created.durationMinutes, 3);
    assert.equal(created.durationSeconds, 180);
    assert.equal(created.questions.length, 3);
    assert.equal(created.startedAt, now.toISOString());
    assert.equal(created.expiresAt, '2026-12-23T09:03:00.000Z');
    assert.equal(created.result, undefined);
    assert.equal('answerKey' in created, false);

    for (const question of created.questions) {
      assert.equal('correctAnswer' in question, false);
      assert.equal('explanation' in question, false);
    }

    const stored = store.sessions.get(created.id);
    assert.ok(stored);
    assert.equal(stored.answerKey.length, 3);
    assert.deepEqual(stored.answerKey[0]?.correctIndexes, [1]);
  });

  it('supports custom duration and chapter selection', async () => {
    const questions = [
      createQuestion(1, { chapterId: CHAPTER_1, chapterName: 'Motion' }),
      createQuestion(2, { chapterId: CHAPTER_2, chapterName: 'Force' }),
      createQuestion(3, {
        chapterId: CHAPTER_3,
        chapterName: 'Energy',
        subjectId: SUBJECT_B,
        subjectName: 'Chemistry',
      }),
    ];
    const store = createFakeExamStore(questions);
    const created = await createInstantExam(
      {
        scope: {
          type: 'chapters',
          chapterIds: [
            CHAPTER_1.toHexString(),
            CHAPTER_2.toHexString(),
            CHAPTER_2.toHexString(),
          ],
        },
        questionCount: 2,
        durationMinutes: 7,
      },
      createDependencies(store),
    );

    assert.equal(created.durationMinutes, 7);
    assert.equal(created.durationSeconds, 420);
    assert.equal(created.questions.length, 2);
    assert.ok(
      created.questions.every(
        (question) =>
          question.chapterId === CHAPTER_1.toHexString() ||
          question.chapterId === CHAPTER_2.toHexString(),
      ),
    );
    const stored = store.sessions.get(created.id);
    assert.deepEqual(stored?.scope, {
      type: 'chapters',
      chapterIds: [CHAPTER_1.toHexString(), CHAPTER_2.toHexString()],
    });
  });

  it('rejects unavailable question counts and non-public questions', async () => {
    const store = createFakeExamStore([
      createQuestion(1),
      createQuestion(2, { status: 'draft' }),
      createQuestion(3, { correctAnswer: 'missing-option' }),
    ]);
    const dependencies = createDependencies(store);

    await assert.rejects(
      () =>
        createInstantExam(
          {
            scope: { type: 'subject', subjectId: SUBJECT_A.toHexString() },
            questionCount: 2,
          },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError &&
        error.status === 400 &&
        error.code === 'INSUFFICIENT_QUESTIONS' &&
        (error.details as { available: number }).available === 1,
    );
  });

  it('lists available subjects and chapters with question counts', async () => {
    const store = createFakeExamStore([
      createQuestion(1, { chapterId: CHAPTER_1, chapterName: 'Motion' }),
      createQuestion(2, { chapterId: CHAPTER_1, chapterName: 'Motion' }),
      createQuestion(3, {
        chapterId: CHAPTER_2,
        chapterName: 'Force',
        subjectId: SUBJECT_B,
        subjectName: 'Chemistry',
      }),
      createQuestion(4, { status: 'draft' }),
    ]);

    const options = await listInstantExamOptions(createDependencies(store));

    assert.deepEqual(options.subjects, [
      { id: SUBJECT_B.toHexString(), name: 'Chemistry', questionCount: 1 },
      { id: SUBJECT_A.toHexString(), name: 'Physics', questionCount: 2 },
    ]);
    assert.deepEqual(options.chapters, [
      {
        id: CHAPTER_2.toHexString(),
        name: 'Force',
        subjectId: SUBJECT_B.toHexString(),
        subjectName: 'Chemistry',
        questionCount: 1,
      },
      {
        id: CHAPTER_1.toHexString(),
        name: 'Motion',
        subjectId: SUBJECT_A.toHexString(),
        subjectName: 'Physics',
        questionCount: 2,
      },
    ]);
  });
});

describe('instant exam submission', () => {
  async function createSession() {
    const questions = [
      createQuestion(1, { marks: 1, correctAnswer: 'B' }),
      createQuestion(2, { marks: 2, correctAnswer: 'C' }),
      createQuestion(3, {
        marks: 1,
        type: 'multiple_choice',
        correctAnswer: ['A', 'D'],
      }),
    ];
    const store = createFakeExamStore(questions);
    const start = new Date('2026-12-23T09:00:00.000Z');
    const session = await createInstantExam(
      {
        scope: { type: 'subject', subjectId: SUBJECT_A.toHexString() },
        questionCount: 3,
        durationMinutes: 2,
      },
      {
        ...createDependencies(store),
        now: () => start,
      },
    );

    return { store, session, start };
  }

  it('scores answers server-side and reveals review after submission', async () => {
    const { store, session, start } = await createSession();
    const first = session.questions.find(
      (question) => question.question === 'Question 1?',
    )!;
    const second = session.questions.find(
      (question) => question.question === 'Question 2?',
    )!;
    const third = session.questions.find(
      (question) => question.question === 'Question 3?',
    )!;
    const submittedAt = new Date(start.getTime() + 45_000);
    const dependencies = {
      ...createDependencies(store),
      now: () => submittedAt,
    };
    const submitted = await submitInstantExam(
      session.id,
      {
        answers: [
          { questionId: first.id, selectedIndexes: [1] },
          { questionId: second.id, selectedIndexes: [0] },
          { questionId: third.id, selectedIndexes: [3, 0] },
        ],
      },
      dependencies,
    );

    assert.equal(submitted.status, 'submitted');
    assert.ok(submitted.result);
    assert.equal(submitted.result.score, 2);
    assert.equal(submitted.result.totalMarks, 4);
    assert.equal(submitted.result.percent, 50);
    assert.equal(submitted.result.correctCount, 2);
    assert.equal(submitted.result.totalCount, 3);
    assert.equal(submitted.result.timeSpentSeconds, 45);

    const reviewByQuestion = new Map(
      submitted.result.answers.map((answer) => [answer.questionId, answer]),
    );
    assert.deepEqual(reviewByQuestion.get(first.id)?.correctIndexes, [1]);
    assert.equal(reviewByQuestion.get(first.id)?.correct, true);
    assert.equal(
      reviewByQuestion.get(first.id)?.explanation,
      'Explanation 1',
    );
    assert.equal(reviewByQuestion.get(second.id)?.correct, false);
    assert.deepEqual(reviewByQuestion.get(third.id)?.correctIndexes, [0, 3]);
    assert.equal(reviewByQuestion.get(third.id)?.correct, true);

    const fetched = await getInstantExamSession(session.id, dependencies);
    assert.equal(fetched.status, 'submitted');
    assert.equal(fetched.result?.score, 2);
    assert.equal(
      store.sessions.get(session.id)?.status,
      'submitted',
    );
  });

  it('treats repeated submissions as idempotent', async () => {
    const { store, session, start } = await createSession();
    const dependencies = {
      ...createDependencies(store),
      now: () => new Date(start.getTime() + 20_000),
    };
    const first = session.questions.find(
      (question) => question.question === 'Question 1?',
    )!;
    const second = session.questions.find(
      (question) => question.question === 'Question 2?',
    )!;
    const third = session.questions.find(
      (question) => question.question === 'Question 3?',
    )!;
    const payload = {
      answers: [
        { questionId: first.id, selectedIndexes: [1] },
        { questionId: second.id, selectedIndexes: [2] },
        { questionId: third.id, selectedIndexes: [0, 3] },
      ],
    };
    const firstAttempt = await submitInstantExam(session.id, payload, dependencies);
    const secondAttempt = await submitInstantExam(
      session.id,
      { answers: [] },
      dependencies,
    );

    assert.equal(firstAttempt.result?.score, 4);
    assert.deepEqual(secondAttempt.result, firstAttempt.result);
  });

  it('rejects invalid answers and expired sessions safely', async () => {
    const { store, session, start } = await createSession();
    const dependencies = {
      ...createDependencies(store),
      now: () => new Date(start.getTime() + 10_000),
    };
    const first = session.questions.find(
      (question) => question.question === 'Question 1?',
    )!;

    await assert.rejects(
      () =>
        submitInstantExam(
          session.id,
          {
            answers: [
              { questionId: first.id, selectedIndexes: [9] },
              { questionId: 'unknown-question', selectedIndexes: [0] },
            ],
          },
          dependencies,
        ),
      (error: unknown) =>
        error instanceof AppError &&
        error.status === 400 &&
        error.code === 'VALIDATION_ERROR' &&
        Array.isArray(error.details) &&
        error.details.length === 2,
    );

    await assert.rejects(
      () =>
        submitInstantExam(
          session.id,
          { answers: [] },
          {
            ...dependencies,
            now: () => new Date(start.getTime() + 180_000),
          },
        ),
      (error: unknown) =>
        error instanceof AppError &&
        error.status === 410 &&
        error.code === 'EXAM_EXPIRED',
    );
    assert.equal(store.sessions.get(session.id)?.status, 'active');
  });

  it('attributes an anonymous session to the signed-in owner on submission', async () => {
    const { store, session, start } = await createSession();
    const owner = {
      userId: '507f1f77bcf86cd799439041',
      role: 'student' as const,
    };
    const dependencies = {
      ...createDependencies(store),
      now: () => new Date(start.getTime() + 20_000),
    };

    const submitted = await submitInstantExam(
      session.id,
      { answers: [] },
      dependencies,
      owner,
    );

    assert.equal(submitted.status, 'submitted');
    const stored = store.sessions.get(session.id);
    assert.equal(stored?.ownerId, owner.userId);
    assert.equal(stored?.ownerRole, 'student');

    await assert.rejects(
      () =>
        getInstantExamSession(session.id, dependencies, {
          userId: '507f1f77bcf86cd799439042',
          role: 'student',
        }),
      (error: unknown) =>
        error instanceof AppError &&
        error.status === 403 &&
        error.code === 'FORBIDDEN',
    );

    const fetchedByOwner = await getInstantExamSession(
      session.id,
      dependencies,
      owner,
    );
    assert.equal(fetchedByOwner.status, 'submitted');
  });

  it('keeps the original owner when an owned session is submitted again', async () => {
    const questions = [createQuestion(1, { correctAnswer: 'B' })];
    const store = createFakeExamStore(questions);
    const start = new Date('2026-12-23T09:00:00.000Z');
    const owner = {
      userId: '507f1f77bcf86cd799439041',
      role: 'student' as const,
    };
    const dependencies = {
      ...createDependencies(store),
      now: () => start,
    };
    const session = await createInstantExam(
      {
        scope: { type: 'subject', subjectId: SUBJECT_A.toHexString() },
        questionCount: 1,
      },
      dependencies,
      owner,
    );

    const firstQuestion = session.questions[0]!;
    const submitted = await submitInstantExam(
      session.id,
      {
        answers: [
          { questionId: firstQuestion.id, selectedIndexes: [1] },
        ],
      },
      dependencies,
      owner,
    );

    assert.equal(submitted.result?.correctCount, 1);
    const stored = store.sessions.get(session.id);
    assert.equal(stored?.ownerId, owner.userId);
    assert.equal(stored?.ownerRole, 'student');

    await assert.rejects(
      () =>
        submitInstantExam(
          session.id,
          { answers: [] },
          dependencies,
          {
            userId: '507f1f77bcf86cd799439042',
            role: 'student',
          },
        ),
      (error: unknown) =>
        error instanceof AppError &&
        error.status === 403 &&
        error.code === 'FORBIDDEN',
    );
  });
});
